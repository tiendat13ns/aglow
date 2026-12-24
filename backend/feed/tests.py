import io
import shutil
import tempfile
from unittest import mock

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import CommandError, call_command
from django.test import Client, TestCase, override_settings
from PIL import Image

from .models import InviteCode, Like, Post, User

PASSWORD = "mat-khau-dai-2026"
GPS_IFD = 0x8825


def photo(size=(2000, 1500), fmt="JPEG", mode="RGB", **save):
    out = io.BytesIO()
    Image.new(mode, size, "purple" if mode != "CMYK" else 0).save(out, fmt, **save)
    return out.getvalue()


def two_in_one():
    out = io.BytesIO()
    main, extra = Image.new("RGB", (400, 300)), Image.new("RGB", (100, 75))
    main.save(out, "MPO", save_all=True, append_images=[extra])
    return out.getvalue()


def photo_with_gps():
    exif = Image.Exif()
    exif[0x0112] = 6  # máy xoay 90 độ
    exif[0x010F] = "MayAnhBiMat"
    exif.get_ifd(GPS_IFD)[1] = "N"
    exif.get_ifd(GPS_IFD)[2] = (21.0, 1.0, 42.5)
    return photo(exif=exif, xmp=b"<x>XmpBiMat</x>", comment=b"CommentBiMat")


# Băm mật khẩu kiểu nhanh, chỉ dùng trong test
@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class Base(TestCase):
    def setUp(self):
        cache.clear()
        self.media = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.media, ignore_errors=True)
        settings = override_settings(MEDIA_ROOT=self.media)
        settings.enable()
        self.addCleanup(settings.disable)
        self.dat = User.objects.create_user("dat", password=PASSWORD)
        self.linh = User.objects.create_user("linh", password=PASSWORD)

    def files(self):
        import pathlib

        return sorted(p.name for p in pathlib.Path(self.media).rglob("*") if p.is_file())

    def upload(self, data=None, caption="", name="a.jpg"):
        data = photo() if data is None else data
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.post("/api/posts", {"image": SimpleUploadedFile(name, data), "caption": caption})


class AuthTests(Base):
    def register(self, code, username="minh.2", password=PASSWORD):
        return self.client.post(
            "/api/auth/register",
            {"code": code, "username": username, "password": password, "tracking_consent": True},
            "application/json",
        )

    def test_dang_ky_va_ma_chi_dung_mot_lan(self):
        invite = InviteCode.objects.create()
        typed = f" {invite.code[:5].lower()}-{invite.code[5:]} "
        self.assertEqual(self.register(typed).status_code, 201)
        self.assertEqual(self.client.get("/api/me").json(), {"user": {"username": "minh.2"}})
        user = User.objects.get(username="minh.2")
        self.assertTrue(user.tracking_consent)
        self.assertFalse(user.is_staff)
        self.assertIn("code", self.register(invite.code, "khac").json())

    def test_xoa_nguoi_dung_khong_lam_ma_dung_lai_duoc(self):
        invite = InviteCode.objects.create()
        self.register(invite.code)
        User.objects.get(username="minh.2").delete()
        self.assertEqual(self.register(invite.code, "khac").status_code, 400)

    def test_loi_dang_ky_khong_lam_mat_ma(self):
        invite = InviteCode.objects.create()
        for username in ["Dat", "đạt", "a b", ".abc", "ab", "a..b", "dat", "abc\n"[:3] + "_"]:
            self.assertIn("username", self.register(invite.code, username).json(), username)
        cache.clear()
        for password in ["ngan", "1234567890123", "password123"]:
            self.assertIn("password", self.register(invite.code, password=password).json(), password)
        self.assertEqual(self.register(invite.code).status_code, 201)

    def test_khong_co_ma_thi_khong_do_duoc_ten(self):
        self.assertEqual(list(self.register("SAIMA", "dat").json()), ["code"])

    def test_dang_nhap_dang_xuat(self):
        ok = {"username": " DAT ", "password": PASSWORD}
        self.assertEqual(self.client.post("/api/auth/login", {**ok, "password": "sai"}).status_code, 400)
        self.assertEqual(self.client.post("/api/auth/login", ok).status_code, 200)
        self.assertEqual(self.client.get("/api/posts").status_code, 200)
        self.assertEqual(self.client.post("/api/auth/logout").status_code, 204)
        self.assertEqual(self.client.get("/api/posts").status_code, 401)

    def test_chan_do_mat_khau(self):
        codes = [self.client.post("/api/auth/login", {"username": "dat", "password": "x"}).status_code for _ in range(11)]
        self.assertEqual(codes, [400] * 10 + [429])

    def test_csrf(self):
        client = Client(enforce_csrf_checks=True)
        body = {"username": "dat", "password": PASSWORD}
        self.assertEqual(client.post("/api/auth/login", body).status_code, 403)
        client.get("/api/me")
        token = {"HTTP_X_CSRFTOKEN": client.cookies["csrftoken"].value}
        self.assertEqual(client.post("/api/auth/login", body, **token).status_code, 200)
        self.assertEqual(client.post("/api/auth/logout").status_code, 403)

    def test_health(self):
        self.assertEqual(self.client.get("/api/health").status_code, 200)
        with mock.patch("feed.views.connection.cursor", side_effect=OSError), self.assertLogs("feed", "ERROR"):
            self.assertEqual(self.client.get("/api/health").status_code, 503)


class PostTests(Base):
    def setUp(self):
        super().setUp()
        self.client.force_login(self.dat)

    def test_dang_anh_xoa_het_thong_tin_rieng_tu(self):
        original = photo_with_gps()
        for secret in (b"MayAnhBiMat", b"XmpBiMat", b"CommentBiMat"):
            self.assertIn(secret, original)
        response = self.upload(original, " Hội An ")
        self.assertEqual(response.status_code, 201, response.content)
        post = response.json()
        self.assertEqual((post["width"], post["height"]), (1200, 1600))  # đã xoay đúng chiều và thu nhỏ
        self.assertEqual((post["caption"], post["author"], post["mine"]), ("Hội An", "dat", True))
        image = self.client.get(post["image_url"])
        self.assertEqual(image["Content-Type"], "image/jpeg")
        data = b"".join(image.streaming_content)
        for secret in (b"MayAnhBiMat", b"XmpBiMat", b"CommentBiMat", b"Exif"):
            self.assertNotIn(secret, data)
        self.assertEqual(len(Image.open(io.BytesIO(data)).getexif()), 0)

    def test_cac_kieu_anh(self):
        for data in (photo(fmt="PNG", mode="RGBA"), photo(mode="CMYK"), photo(mode="L"), photo((3, 2)), two_in_one()):
            self.assertEqual(self.upload(data).status_code, 201)

    def test_tu_choi_file_khong_hop_le(self):
        svg = b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"
        for data in (svg, b"MZ", photo(fmt="GIF"), photo()[:3000], photo((9000, 9000), "PNG", "1")):
            response = self.upload(data)
            self.assertEqual(response.status_code, 400)
            self.assertIn("detail", response.json())
        with override_settings(MAX_UPLOAD_BYTES=100):
            self.assertEqual(self.upload().status_code, 400)
        self.assertEqual(self.upload(caption="a" * 201).status_code, 400)
        self.assertEqual(self.client.post("/api/posts", {}).status_code, 400)
        self.assertEqual(self.files(), [])

    def test_loi_giua_chung_khong_de_lai_file(self):
        self.client.raise_request_exception = False
        with mock.patch.object(Post, "save", side_effect=RuntimeError), self.assertLogs("django.request", "ERROR"):
            self.assertEqual(self.upload().status_code, 500)
        self.assertEqual(self.files(), [])

    def test_chua_dang_nhap_khong_xem_duoc_anh(self):
        url = self.upload().json()["image_url"]
        self.client.logout()
        self.assertEqual(self.client.get(url).status_code, 401)

    def test_xoa_anh(self):
        post = self.upload().json()
        self.assertEqual(len(self.files()), 2)
        url = f"/api/posts/{post['id']}"
        self.client.force_login(self.linh)
        self.assertEqual(self.client.delete(url).status_code, 403)
        self.client.force_login(self.dat)
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertEqual((self.files(), Post.objects.count()), ([], 0))

    def test_tha_tim(self):
        url = f"/api/posts/{self.upload().json()['id']}/like"
        for _ in range(2):
            self.assertEqual(self.client.put(url).json(), {"like_count": 1, "liked": True})
        self.client.force_login(self.linh)
        self.assertEqual(self.client.put(url).json(), {"like_count": 2, "liked": True})
        self.assertEqual(self.client.delete(url).json(), {"like_count": 1, "liked": False})
        self.assertEqual(Like.objects.count(), 1)
        post = self.client.get("/api/posts").json()["posts"][0]
        self.assertEqual((post["like_count"], post["liked"], post["mine"]), (1, False, False))

    def test_phan_trang_va_so_cau_truy_van(self):
        Post.objects.bulk_create(Post(author=self.dat, caption=str(i), width=1, height=1) for i in range(23))
        seen, query = [], ""
        while query is not None:
            with self.assertNumQueries(3):  # phiên, người dùng, danh sách ảnh
                page = self.client.get(f"/api/posts?{query}").json()
            seen += [p["caption"] for p in page["posts"]]
            query = page["next"]
        self.assertEqual(len(set(seen)), 23)
        self.assertEqual(len(seen), 23)


class SampleTests(Base):
    def test_them_va_go_anh_mau(self):
        out = io.StringIO()
        call_command("anh_mau", stdout=out)
        self.assertEqual((User.objects.count(), Post.objects.count()), (6, 8))
        with self.assertRaises(CommandError):
            call_command("anh_mau", stdout=out)
        with self.captureOnCommitCallbacks(execute=True):
            call_command("anh_mau", "--xoa", stdout=out)
        self.assertEqual(sorted(User.objects.values_list("username", flat=True)), ["dat", "linh"])
        self.assertEqual((Post.objects.count(), self.files()), (0, []))

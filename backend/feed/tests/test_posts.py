import io
from unittest import mock

from django.conf import settings
from django.core.management import CommandError, call_command
from django.test import override_settings
from PIL import Image

from config.settings import s3_storage

from ..models import Like, Post, User
from .base import Base, photo, photo_with_gps, two_in_one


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

    def test_tren_s3_chi_nguoi_dang_nhap_nhan_duoc_link_tam(self):
        post = self.post_by(self.dat, feed_key="feed/a.jpg", original_key="originals/a.jpg")
        url = f"/api/posts/{post.pk}/image"
        storages = {**settings.STORAGES, "default": s3_storage("kho-anh", "ap-southeast-1")}
        key = {"AWS_ACCESS_KEY_ID": "test", "AWS_SECRET_ACCESS_KEY": "test"}
        with mock.patch.dict("os.environ", key), override_settings(S3_BUCKET="kho-anh", STORAGES=storages):
            link = self.client.get(url)
            self.client.logout()
            self.assertEqual(self.client.get(url).status_code, 401)
        self.assertEqual(link.status_code, 302)
        self.assertTrue(link["Location"].startswith("https://kho-anh.s3.ap-southeast-1.amazonaws.com/feed/a.jpg?"))
        self.assertIn("X-Amz-Expires=600", link["Location"])
        self.assertEqual(link["Cache-Control"], "private, max-age=300")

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

import io

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client
from django.test.client import BOUNDARY, MULTIPART_CONTENT, encode_multipart
from PIL import Image

from ..models import Comment, Like, User
from .base import PASSWORD, Base, photo, photo_with_gps


class SocialTests(Base):
    def setUp(self):
        super().setUp()
        self.client.force_login(self.dat)

    def feed(self, query=""):
        return [p["caption"] for p in self.client.get(f"/api/posts?{query}").json()["posts"]]

    def test_binh_luan(self):
        post = self.post_by(self.linh)
        url = f"/api/posts/{post.pk}/comments"
        first = self.client.post(url, {"text": "  Đẹp quá  "})
        self.assertEqual((first.status_code, first.json()["text"], first.json()["can_delete"]), (201, "Đẹp quá", True))
        for text in ("", "   ", "a" * 301):
            self.assertEqual(self.client.post(url, {"text": text}).status_code, 400)
        self.client.post(url, {"text": "Hai"})
        self.assertEqual([c["text"] for c in self.client.get(url).json()["comments"]], ["Hai", "Đẹp quá"])
        self.assertEqual(self.client.get("/api/posts").json()["posts"][0]["comment_count"], 2)

        khac = User.objects.create_user("khac", password=PASSWORD)
        mine, other = Comment.objects.order_by("pk")
        self.client.force_login(khac)
        self.assertEqual(self.client.delete(f"/api/comments/{mine.pk}").status_code, 403)
        self.client.force_login(self.linh)  # chủ ảnh dọn được bình luận của người khác
        self.assertEqual(self.client.delete(f"/api/comments/{mine.pk}").status_code, 204)
        self.client.force_login(self.dat)  # người viết tự xóa được
        self.assertEqual(self.client.delete(f"/api/comments/{other.pk}").status_code, 204)
        self.assertEqual(Comment.objects.count(), 0)

    def test_chan_binh_luan_don_dap(self):
        url = f"/api/posts/{self.post_by(self.linh).pk}/comments"
        self.assertEqual([self.client.post(url, {"text": "x"}).status_code for _ in range(21)][-1], 429)

    def test_dem_tim_va_binh_luan_khong_nhan_cheo(self):
        post = self.post_by(self.dat)
        for user in (self.dat, self.linh):
            Like.objects.create(post=post, user=user)
        for text in "abc":
            Comment.objects.create(post=post, author=self.dat, text=text)
        data = self.client.get("/api/posts").json()["posts"][0]
        self.assertEqual((data["like_count"], data["comment_count"]), (2, 3))

    def test_theo_doi(self):
        self.post_by(self.linh, caption="của linh")
        self.post_by(self.dat, caption="của dat")
        self.assertEqual(self.feed("following=1"), [])
        for _ in range(2):
            person = self.client.put("/api/users/linh/follow").json()
            self.assertEqual((person["followed"], person["follower_count"]), (True, 1))
        self.assertEqual(self.feed("following=1"), ["của linh"])
        self.assertEqual([u["username"] for u in self.client.get("/api/users/linh/followers").json()["users"]], ["dat"])
        self.assertEqual([u["username"] for u in self.client.get("/api/users/dat/following").json()["users"]], ["linh"])
        self.assertEqual(self.client.put("/api/users/dat/follow").status_code, 400)
        self.assertEqual(self.client.put("/api/users/khongco/follow").status_code, 404)
        self.client.force_login(self.linh)
        dat = self.client.get("/api/users/dat").json()
        self.assertEqual((dat["follows_me"], dat["followed"], dat["following_count"]), (True, False, 1))
        self.client.force_login(self.dat)
        self.assertEqual(self.client.delete("/api/users/linh/follow").json()["follower_count"], 0)

    def test_trang_ca_nhan(self):
        self.post_by(self.linh, caption="1")
        self.post_by(self.dat, caption="2")
        self.assertEqual(self.feed("author=linh"), ["1"])
        self.assertEqual(self.client.get("/api/users/linh").json()["post_count"], 1)
        self.assertNotIn("email", self.client.get("/api/users/linh").json())
        self.linh.is_active = False
        self.linh.save()
        self.assertEqual(self.client.get("/api/users/linh").status_code, 404)
        self.assertEqual([u["username"] for u in self.client.get("/api/users").json()["users"]], ["dat"])

    def test_dia_diem_va_sua_bai(self):
        image = SimpleUploadedFile("a.jpg", photo())
        post = self.client.post("/api/posts", {"image": image, "caption": "x", "location": "  Hội An,\n Đà Nẵng "}).json()
        self.assertEqual(post["location"], "Hội An, Đà Nẵng")
        self.post_by(self.linh, caption="khác")
        self.assertEqual(self.feed("place=Hội An, Đà Nẵng"), ["x"])
        self.assertEqual(self.client.get("/api/places").json(), {"places": ["Hội An, Đà Nẵng"]})

        url = f"/api/posts/{post['id']}"
        edited = self.client.patch(url, {"caption": "mới"}, "application/json").json()
        self.assertEqual((edited["caption"], edited["location"]), ("mới", "Hội An, Đà Nẵng"))
        self.assertEqual(self.client.patch(url, {"location": ""}, "application/json").json()["location"], "")
        self.assertEqual(self.client.patch(url, {"caption": "a" * 201}, "application/json").status_code, 400)
        self.client.force_login(self.linh)
        self.assertEqual(self.client.patch(url, {"caption": "phá"}, "application/json").status_code, 403)

    def put_avatar(self, data):
        body = encode_multipart(BOUNDARY, {"image": SimpleUploadedFile("a.jpg", data)})
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.put("/api/me/avatar", body, MULTIPART_CONTENT)

    def test_anh_dai_dien(self):
        self.assertIsNone(self.client.get("/api/me").json()["user"]["avatar"])
        first = self.put_avatar(photo_with_gps()).json()["user"]["avatar"]
        response = self.client.get(first)
        data = b"".join(response.streaming_content)
        self.assertEqual(Image.open(io.BytesIO(data)).size, (320, 320))
        self.assertNotIn(b"Exif", data)
        self.assertNotEqual(self.put_avatar(photo()).json()["user"]["avatar"], first)
        self.assertEqual(len(self.files()), 1)  # ảnh cũ đã được dọn
        self.assertEqual(self.put_avatar(b"hong").status_code, 400)
        with self.captureOnCommitCallbacks(execute=True):
            self.assertIsNone(self.client.delete("/api/me/avatar").json()["user"]["avatar"])
        self.assertEqual((self.files(), self.client.get(first).status_code), ([], 404))

    def test_doi_mat_khau(self):
        other = Client()
        other.force_login(self.dat)
        new = "mat-khau-moi-2027"
        send = lambda old, new: self.client.post("/api/me/password", {"old": old, "new": new})  # noqa: E731
        self.assertIn("old", send("sai", new).json())
        self.assertIn("new", send(PASSWORD, "ngan").json())
        self.assertEqual(send(PASSWORD, new).status_code, 204)
        self.assertEqual(self.client.get("/api/posts").status_code, 200)
        self.assertEqual(other.get("/api/posts").status_code, 401)  # máy khác bị đăng xuất
        self.assertTrue(Client().login(username="dat", password=new))

    def test_chua_dang_nhap_thi_khong_xem_duoc_gi(self):
        pk = self.post_by(self.dat).pk
        self.client.logout()
        for url in ("posts", "users", "users/dat", "users/dat/avatar", "users/dat/followers", "places", f"posts/{pk}/comments"):
            self.assertEqual(self.client.get(f"/api/{url}").status_code, 401, url)

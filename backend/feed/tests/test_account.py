from unittest import mock

from django.core.cache import cache
from django.test import Client

from ..models import InviteCode, User
from .base import PASSWORD, Base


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
        self.assertEqual(self.client.get("/api/me").json(), {"user": {"username": "minh.2", "avatar": None}})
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

    def test_gia_dia_chi_khong_ne_duoc_gioi_han(self):
        # CloudFront và Nginx luôn thêm 2 địa chỉ thật vào cuối, phần trước đó là do người gọi tự ghi
        def status(fake, real="203.0.113.7"):
            chain = f"{fake}, {real}, 130.176.0.1"
            body = {"username": "dat", "password": "x"}
            return self.client.post("/api/auth/login", body, HTTP_X_FORWARDED_FOR=chain).status_code

        self.assertEqual([status(f"10.0.0.{i}") for i in range(11)], [400] * 10 + [429])
        self.assertEqual(status("10.0.0.1", real="203.0.113.8"), 400)  # người khác không bị vạ lây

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
        with mock.patch("feed.api.health.connection.cursor", side_effect=OSError), self.assertLogs("feed", "ERROR"):
            self.assertEqual(self.client.get("/api/health").status_code, 503)

from ..models import Comment, InviteCode, User
from .base import PASSWORD, Base


class TrangQuanTri(Base):
    def setUp(self):
        super().setUp()
        self.client.force_login(User.objects.create_superuser("chu", password=PASSWORD))
        self.invite = InviteCode.objects.create(note="Lan")
        self.photo = self.post_by(self.dat)
        self.comment = Comment.objects.create(post=self.photo, author=self.linh, text="<b>đẹp</b>")

    def test_mo_duoc_moi_trang(self):
        pages = ["", "feed/", "password_change/", "feed/user/add/", "feed/invitecode/add/"]
        for name, item in (("user", self.linh), ("post", self.photo), ("comment", self.comment), ("invitecode", self.invite)):
            pages += [f"feed/{name}/", f"feed/{name}/?q=a", f"feed/{name}/{item.pk}/change/", f"feed/{name}/{item.pk}/delete/"]
        for page in pages:
            self.assertEqual(self.client.get(f"/admin/{page}").status_code, 200, page)
        self.assertNotContains(self.client.get("/admin/feed/comment/"), "<b>đẹp</b>")

    def test_link_moi_chi_hien_khi_chua_dung(self):
        link = f"/dang-ky?ma={self.invite.code}"
        self.assertContains(self.client.get("/admin/"), link)
        self.assertContains(self.client.get("/admin/feed/invitecode/"), link)
        self.invite.used_by, self.invite.used_at = self.linh, self.linh.date_joined
        self.invite.save()
        self.assertNotContains(self.client.get("/admin/"), link)
        self.assertContains(self.client.get("/admin/feed/invitecode/"), "linh đã dùng")

    def test_nguoi_thuong_khong_vao_duoc(self):
        self.client.force_login(self.dat)
        self.assertEqual(self.client.get("/admin/").status_code, 302)

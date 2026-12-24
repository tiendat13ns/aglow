import re
import secrets
import uuid

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinLengthValidator, RegexValidator
from django.db import models
from django.utils import timezone


class User(AbstractUser):
    username = models.CharField(
        "tên đăng nhập",
        max_length=30,
        unique=True,
        validators=[
            MinLengthValidator(3, "Tên đăng nhập cần ít nhất 3 ký tự."),
            RegexValidator(
                r"\A[a-z0-9]+(\.[a-z0-9]+)*\Z",
                "Chỉ dùng chữ thường không dấu, số và dấu chấm ở giữa.",
            ),
        ],
        error_messages={"unique": "Tên này đã có người dùng. Bạn chọn tên khác nhé."},
    )
    tracking_consent = models.BooleanField("cho phép ghi lại hành vi xem", default=False)
    avatar_key = models.CharField("ảnh đại diện", max_length=100, blank=True, editable=False)

    REQUIRED_FIELDS = []  # không hỏi email khi tạo tài khoản quản trị

    class Meta:
        verbose_name = "người dùng"
        verbose_name_plural = "người dùng"


# Bỏ các ký tự dễ nhìn nhầm: 0/O, 1/I/L
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def new_code():
    return "".join(secrets.choice(CODE_ALPHABET) for _ in range(10))


class InviteCode(models.Model):
    code = models.CharField("mã", max_length=10, unique=True, default=new_code, editable=False)
    note = models.CharField("gửi cho ai", max_length=100, blank=True)
    created_at = models.DateTimeField("tạo lúc", auto_now_add=True)
    used_by = models.OneToOneField(
        settings.AUTH_USER_MODEL, models.SET_NULL, null=True, blank=True, editable=False, verbose_name="người dùng mã"
    )
    used_at = models.DateTimeField("dùng lúc", null=True, blank=True, editable=False)

    class Meta:
        verbose_name = "mã mời"
        verbose_name_plural = "mã mời"

    def __str__(self):
        return self.code

    @staticmethod
    def normalize(text):
        return re.sub(r"[\s-]", "", text).upper()


class Post(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="posts", verbose_name="người đăng")
    caption = models.CharField("chú thích", max_length=200, blank=True)
    location = models.CharField("địa điểm", max_length=100, blank=True)
    original_key = models.CharField("ảnh gốc", max_length=100, editable=False)
    feed_key = models.CharField("ảnh thu nhỏ", max_length=100, editable=False)
    width = models.PositiveIntegerField("rộng", editable=False)
    height = models.PositiveIntegerField("cao", editable=False)
    created_at = models.DateTimeField("đăng lúc", auto_now_add=True)

    class Meta:
        verbose_name = "ảnh"
        verbose_name_plural = "ảnh"
        indexes = [models.Index(fields=["-created_at"], name="post_moi_nhat")]

    def __str__(self):
        return f"ảnh của {self.author} lúc {timezone.localtime(self.created_at):%H:%M %d/%m/%Y}"


class Like(models.Model):
    post = models.ForeignKey(Post, models.CASCADE, related_name="likes")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="likes")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "lượt thích"
        verbose_name_plural = "lượt thích"
        constraints = [models.UniqueConstraint(fields=["post", "user"], name="moi_nguoi_mot_tim")]

    def __str__(self):
        return f"của {self.user}"


class Comment(models.Model):
    post = models.ForeignKey(Post, models.CASCADE, related_name="comments", verbose_name="ảnh")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="comments", verbose_name="người viết")
    text = models.CharField("nội dung", max_length=300)
    created_at = models.DateTimeField("viết lúc", auto_now_add=True)

    class Meta:
        verbose_name = "bình luận"
        verbose_name_plural = "bình luận"
        indexes = [models.Index(fields=["post", "-created_at"], name="binh_luan_theo_anh")]

    def __str__(self):
        return self.text[:50]


class Follow(models.Model):
    follower = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="following_links")
    followed = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="follower_links")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "lượt theo dõi"
        verbose_name_plural = "lượt theo dõi"
        constraints = [
            models.UniqueConstraint(fields=["follower", "followed"], name="moi_nguoi_theo_doi_mot_lan"),
            models.CheckConstraint(condition=~models.Q(follower=models.F("followed")), name="khong_tu_theo_doi_minh"),
        ]

    def __str__(self):
        return f"{self.follower} theo dõi {self.followed}"

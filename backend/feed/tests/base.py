"""Dữ liệu mẫu và lớp nền dùng chung cho mọi bài test."""

import io
import pathlib
import shutil
import tempfile

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image

from ..models import Post, User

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

    def post_by(self, user, **fields):
        return Post.objects.create(author=user, width=1, height=1, **fields)

    def files(self):
        return sorted(p.name for p in pathlib.Path(self.media).rglob("*") if p.is_file())

    def upload(self, data=None, caption="", name="a.jpg"):
        data = photo() if data is None else data
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.post("/api/posts", {"image": SimpleUploadedFile(name, data), "caption": caption})

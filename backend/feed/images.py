"""Kiểm tra và thu nhỏ ảnh. Khi lên AWS, phần này chuyển sang worker đọc hàng đợi SQS."""

import io
import warnings

from django.conf import settings
from PIL import Image, ImageOps

FEED_SIZE = 1600
AVATAR_SIZE = 320
# MPO: JPEG kèm ảnh phụ, nhiều điện thoại chụp ra kiểu này. Pillow mở nó qua bộ đọc JPEG.
FORMATS = {"JPEG": "jpg", "MPO": "jpg", "PNG": "png"}


class BadImage(Exception):
    pass


def make_feed_image(file):
    """Trả về (đuôi ảnh gốc, dữ liệu JPEG đã thu nhỏ, rộng, cao)."""
    return _shrink(file, lambda image: ImageOps.contain(image, (FEED_SIZE, FEED_SIZE)) if max(image.size) > FEED_SIZE else image)


def make_avatar(file):
    """Cắt vuông ở giữa, trả về dữ liệu JPEG."""
    return _shrink(file, lambda image: ImageOps.fit(image, (AVATAR_SIZE, AVATAR_SIZE), Image.Resampling.LANCZOS))[1]


def _shrink(file, resize):
    try:
        with warnings.catch_warnings():
            # Kích thước do mình tự chặn bên dưới, trước khi giải nén
            warnings.simplefilter("ignore", Image.DecompressionBombWarning)
            image = Image.open(file, formats=["JPEG", "PNG"])
        if image.width * image.height > settings.MAX_UPLOAD_PIXELS:
            raise BadImage("Ảnh có kích thước quá lớn. Bạn chọn ảnh khác nhé.")
        extension = FORMATS[image.format]
        # Chỉ giữ bảng màu của ảnh RGB; bảng màu của ảnh in (CMYK) sẽ sai sau khi đổi
        icc = image.info.get("icc_profile") if image.mode == "RGB" else None
        image = ImageOps.exif_transpose(image)
        rgba = resize(image.convert("RGBA"))
    except BadImage:
        raise
    except Exception as error:
        # Pillow báo nhiều loại lỗi khác nhau khi file hỏng
        raise BadImage("Không đọc được ảnh này. Bạn dùng file JPG hoặc PNG nhé.") from error

    # Dán điểm ảnh sang ảnh mới để bỏ hết thông tin kèm theo (GPS, máy chụp, XMP)
    clean = Image.new("RGB", rgba.size, "white")
    clean.paste(rgba, mask=rgba)
    out = io.BytesIO()
    clean.save(out, "JPEG", quality=85, optimize=True, progressive=True, icc_profile=icc)
    return extension, out.getvalue(), clean.width, clean.height

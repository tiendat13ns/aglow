"""Thêm vài bài đăng mẫu để xem giao diện: python manage.py anh_mau. Gỡ ra: thêm --xoa."""

from datetime import timedelta
from io import BytesIO

from django.conf import settings
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from feed.images import make_feed_image
from feed.models import Like, Post, User

FOLDER = settings.BASE_DIR.parent / "frontend" / "public" / "mau"
MARK = "tài khoản mẫu"  # ghi ở ô họ, để lúc gỡ không đụng vào người thật
USERS = ["linh.chup", "minh.anh", "hoang.vu", "thao.nguyen"]
# tên file, người đăng, đăng cách đây bao nhiêu giờ, số tim, chú thích
POSTS = [
    ("thuyen", 0, 2, 3, "Phú Quốc lúc 6 giờ chiều. Không chỉnh màu gì đâu nhé."),
    ("hoa", 3, 5, 2, "Nắng chiều vào đúng góc bàn."),
    ("den-long", 1, 26, 4, "Hội An tối rằm, cả phố tắt điện chỉ còn đèn lồng."),
    ("hang-hoa", 2, 50, 1, "Gánh hoa đầu phố, sáng nào đi làm cũng gặp."),
    ("hoang-hon", 0, 75, 3, "Đứng chờ cả tiếng mới có người đi ngang qua."),
    ("long-bien", 2, 120, 2, "Tàu qua cầu Long Biên. Rung cả tay lúc bấm máy."),
    ("ruong", 1, 200, 2, "Mùa nước đổ. Đi bộ hai tiếng mới tới chỗ này."),
    ("thung-chai", 3, 300, 1, ""),
]


class Command(BaseCommand):
    help = "Thêm hoặc gỡ các bài đăng mẫu"

    def add_arguments(self, parser):
        parser.add_argument("--xoa", action="store_true", help="gỡ tài khoản và ảnh mẫu")

    @transaction.atomic
    def handle(self, *args, xoa, **options):
        samples = User.objects.filter(last_name=MARK)
        if xoa:
            samples.delete()
            self.stdout.write("Đã gỡ ảnh mẫu.")
            return
        if samples.exists():
            raise CommandError("Đã có ảnh mẫu. Gỡ ra trước bằng: python manage.py anh_mau --xoa")
        if User.objects.filter(username__in=USERS).exists():
            raise CommandError("Đã có người thật dùng một trong các tên: " + ", ".join(USERS))
        users = []
        for name in USERS:
            user = User(username=name, last_name=MARK)
            user.set_unusable_password()  # không ai đăng nhập được bằng tài khoản mẫu
            user.save()
            users.append(user)
        for file, author, hours, likes, caption in POSTS:
            with (FOLDER / f"{file}.jpg").open("rb") as source:
                extension, image, width, height = make_feed_image(source)
                post = Post(author=users[author], caption=caption, width=width, height=height)
                source.seek(0)
                post.original_key = default_storage.save(f"originals/{post.id}.{extension}", source)
            post.feed_key = default_storage.save(f"feed/{post.id}.jpg", BytesIO(image))
            post.save()
            Post.objects.filter(pk=post.pk).update(created_at=timezone.now() - timedelta(hours=hours))
            Like.objects.bulk_create(Like(post=post, user=user) for user in users[:likes])
        self.stdout.write(f"Đã thêm {len(POSTS)} ảnh mẫu.")

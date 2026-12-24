"""Thêm vài bài đăng mẫu để xem giao diện: python manage.py anh_mau. Gỡ ra: thêm --xoa."""

from datetime import timedelta
from io import BytesIO

from django.conf import settings
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from feed.images import make_feed_image
from feed.models import Comment, Follow, Like, Post, User

FOLDER = settings.BASE_DIR.parent / "frontend" / "public" / "mau"
MARK = "tài khoản mẫu"  # ghi ở ô họ, để lúc gỡ không đụng vào người thật
USERS = ["linh.chup", "minh.anh", "hoang.vu", "thao.nguyen"]
# tên file, người đăng, đăng cách đây bao nhiêu giờ, số tim, địa điểm, chú thích
POSTS = [
    ("thuyen", 0, 2, 3, "Phú Quốc, An Giang", "Phú Quốc lúc 6 giờ chiều. Không chỉnh màu gì đâu nhé."),
    ("hoa", 3, 5, 2, "", "Nắng chiều vào đúng góc bàn."),
    ("den-long", 1, 26, 4, "Hội An, Đà Nẵng", "Hội An tối rằm, cả phố tắt điện chỉ còn đèn lồng."),
    ("hang-hoa", 2, 50, 1, "Phố cổ, Hà Nội", "Gánh hoa đầu phố, sáng nào đi làm cũng gặp."),
    ("hoang-hon", 0, 75, 3, "", "Đứng chờ cả tiếng mới có người đi ngang qua."),
    ("long-bien", 2, 120, 2, "Cầu Long Biên, Hà Nội", "Tàu qua cầu Long Biên. Rung cả tay lúc bấm máy."),
    ("ruong", 1, 200, 2, "Sa Pa, Lào Cai", "Mùa nước đổ. Đi bộ hai tiếng mới tới chỗ này."),
    ("thung-chai", 3, 300, 1, "Hội An, Đà Nẵng", ""),
]
# thứ tự ảnh ở trên, người viết, nội dung
COMMENTS = [
    (0, 1, "Màu trời đẹp thế"),
    (0, 3, "Chỗ này ở bãi nào vậy?"),
    (0, 0, "Bãi Trường nhé, đi khoảng 5 rưỡi là vừa đẹp."),
    (2, 0, "Tối rằm nào mình đi lại đi"),
    (3, 3, "Ảnh này in ra treo được luôn"),
    (6, 2, "Hai tiếng mà cũng đi được, nể thật"),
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
        posts = []
        for file, author, hours, likes, location, caption in POSTS:
            with (FOLDER / f"{file}.jpg").open("rb") as source:
                extension, image, width, height = make_feed_image(source)
                post = Post(author=users[author], caption=caption, location=location, width=width, height=height)
                source.seek(0)
                post.original_key = default_storage.save(f"originals/{post.id}.{extension}", source)
            post.feed_key = default_storage.save(f"feed/{post.id}.jpg", BytesIO(image))
            post.save()
            posts.append(post)
            Post.objects.filter(pk=post.pk).update(created_at=timezone.now() - timedelta(hours=hours))
            Like.objects.bulk_create(Like(post=post, user=user) for user in users[:likes])
        for post, author, text in COMMENTS:
            Comment.objects.create(post=posts[post], author=users[author], text=text)
        Follow.objects.bulk_create(Follow(follower=a, followed=b) for a in users for b in users[:2] if a != b)
        self.stdout.write(f"Đã thêm {len(POSTS)} ảnh mẫu.")

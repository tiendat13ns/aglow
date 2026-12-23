from django.core.files.storage import default_storage
from django.db import transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import Post


@receiver(post_delete, sender=Post)
def delete_files(sender, instance, **kwargs):
    """Chạy cả khi xóa trong trang quản trị hoặc khi xóa tài khoản."""
    keys = [instance.original_key, instance.feed_key]
    transaction.on_commit(lambda: [default_storage.delete(key) for key in keys if key])

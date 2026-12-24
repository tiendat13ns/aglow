from django.core.files.storage import default_storage
from django.db import transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import Post, User


@receiver(post_delete, sender=Post)
def delete_files(sender, instance, **kwargs):
    """Chạy cả khi xóa trong trang quản trị hoặc khi xóa tài khoản."""
    delete_after_commit(instance.original_key, instance.feed_key)


@receiver(post_delete, sender=User)
def delete_avatar(sender, instance, **kwargs):
    delete_after_commit(instance.avatar_key)


def delete_after_commit(*keys):
    transaction.on_commit(lambda: [default_storage.delete(key) for key in keys if key])

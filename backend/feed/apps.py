from django.apps import AppConfig


class FeedConfig(AppConfig):
    name = "feed"
    verbose_name = "Trang ảnh"

    def ready(self):
        from . import signals  # noqa: F401

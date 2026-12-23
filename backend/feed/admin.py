from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.contrib.auth.models import Group

from .models import InviteCode, Post, User

admin.site.unregister(Group)


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    list_display = ["username", "is_staff", "is_active", "tracking_consent", "date_joined", "last_login"]
    list_filter = ["is_staff", "is_active"]
    search_fields = ["username"]
    fieldsets = [
        (None, {"fields": ["username", "password"]}),
        ("Quyền", {"fields": ["is_active", "is_staff", "is_superuser"]}),
        ("Theo dõi", {"fields": ["tracking_consent"]}),
        ("Mốc thời gian", {"fields": ["date_joined", "last_login"]}),
    ]
    readonly_fields = ["date_joined", "last_login", "tracking_consent"]


@admin.register(InviteCode)
class InviteCodeAdmin(admin.ModelAdmin):
    list_display = ["code", "note", "used_by", "used_at", "created_at"]
    readonly_fields = ["code", "used_by", "used_at"]
    ordering = ["-created_at"]


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ["author", "caption", "created_at"]
    readonly_fields = ["id", "author", "original_key", "feed_key", "width", "height", "created_at"]
    ordering = ["-created_at"]
    list_select_related = ["author"]

    def has_add_permission(self, request):
        return False

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import Group
from django.db.models import Count, Q
from django.urls import reverse
from django.utils.html import format_html
from django.utils.text import capfirst

from .api.common import count_of
from .api.serializers import avatar_url
from .models import Comment, Follow, InviteCode, Like, Post, User

admin.site.unregister(Group)
admin.site.site_header = admin.site.site_title = "aglow"
admin.site.index_title = "Tổng quan"
admin.site.enable_nav_sidebar = False  # menu nằm trong templates/admin/base_site.html
admin.site.empty_value_display = "–"


def face(user):
    if user.avatar_key:
        return format_html('<img class="face" src="{}" alt="" loading="lazy">', avatar_url(user))
    return format_html('<span class="face" aria-hidden="true">{}</span>', user.username[0].upper())


def person(user):
    return format_html('<span class="person">{}{}</span>', face(user), user.username)


def picture(post, css="thumb"):
    return format_html('<img class="{}" src="/api/posts/{}/image" alt="" loading="lazy">', css, post.pk)


def badge(text, kind):
    return format_html('<span class="badge {}">{}</span>', kind, text)


def invite_path(invite):
    return f"/dang-ky?ma={invite.code}"


def copy_button(invite):
    return format_html('<button type="button" class="copy" data-copy="{}">Chép link mời</button>', invite_path(invite))


def invites_left():
    return InviteCode.objects.filter(used_at__isnull=True)


def dashboard(since):
    """Số liệu cho trang tổng quan: tổng số, và số mới tính từ `since`."""

    def tile(label, name, model, date):
        numbers = model.objects.aggregate(total=Count("pk"), new=Count("pk", filter=Q(**{f"{date}__gte": since})))
        return {"label": label, "url": reverse(f"admin:feed_{name}_changelist"), **numbers}

    return {
        "tiles": [
            tile("Người dùng", "user", User, "date_joined"),
            tile("Ảnh", "post", Post, "created_at"),
            tile("Bình luận", "comment", Comment, "created_at"),
        ],
        "invites_left": invites_left().count(),
        "invites": [(i, copy_button(i)) for i in invites_left().order_by("-created_at")[:5]],
        "posts": [(p, picture(p)) for p in Post.objects.select_related("author").order_by("-created_at")[:8]],
        "users": [(u, person(u)) for u in User.objects.order_by("-date_joined")[:5]],
    }


class ShortTitle:
    """Tiêu đề trang danh sách là "Ảnh" thay cho "Chọn ảnh để thay đổi"."""

    def changelist_view(self, request, extra_context=None):
        title = capfirst(self.model._meta.verbose_name_plural)
        return super().changelist_view(request, {"title": title, **(extra_context or {})})


class RoleFilter(admin.SimpleListFilter):
    title = "vai trò"
    parameter_name = "vai-tro"
    roles = {
        "quan-tri": ("Quản trị", Q(is_active=True, is_staff=True)),
        "thanh-vien": ("Thành viên", Q(is_active=True, is_staff=False)),
        "da-khoa": ("Đã khóa", Q(is_active=False)),
    }

    def lookups(self, request, model_admin):
        return [(key, label) for key, (label, _) in self.roles.items()]

    def queryset(self, request, queryset):
        return queryset.filter(self.roles[self.value()][1]) if self.value() in self.roles else queryset


@admin.register(User)
class UserAdmin(ShortTitle, DjangoUserAdmin):
    add_form = UserCreationForm
    add_form_template = None
    add_fieldsets = [(None, {"fields": ["username", "password1", "password2"]})]
    list_display = ["who", "role", "posts", "followers", "date_joined", "last_login"]
    list_filter = [RoleFilter]
    show_facets = admin.ShowFacets.ALWAYS
    search_fields = ["username"]
    search_help_text = "Tìm theo tên đăng nhập"
    ordering = ["-date_joined"]
    list_per_page = 50
    fieldsets = [
        (None, {"fields": ["username", "password"]}),
        ("Quyền", {"fields": ["is_active", "is_staff", "is_superuser"]}),
        ("Quyền riêng tư", {"fields": ["tracking_consent"]}),
        ("Mốc thời gian", {"fields": ["date_joined", "last_login"]}),
    ]
    readonly_fields = ["date_joined", "last_login", "tracking_consent"]

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(
            post_count=count_of(Post, "author"), follower_count=count_of(Follow, "followed")
        )

    def get_form(self, request, obj=None, **kwargs):
        form = super().get_form(request, obj, **kwargs)
        if "password" in form.base_fields:
            form.base_fields["password"].help_text = "Hệ thống chỉ lưu bản băm (hash) nên không ai xem lại được mật khẩu, chỉ đặt được mật khẩu mới."
        return form

    @admin.display(description="tên đăng nhập", ordering="username")
    def who(self, user):
        return person(user)

    @admin.display(description="vai trò", ordering="is_staff")
    def role(self, user):
        if not user.is_active:
            return badge("Đã khóa", "bad")
        return badge("Quản trị", "strong") if user.is_staff else badge("Thành viên", "")

    @admin.display(description="ảnh", ordering="post_count")
    def posts(self, user):
        return user.post_count

    @admin.display(description="người theo dõi", ordering="follower_count")
    def followers(self, user):
        return user.follower_count


@admin.register(InviteCode)
class InviteCodeAdmin(ShortTitle, admin.ModelAdmin):
    list_display = ["code", "note", "status", "link", "created_at"]
    readonly_fields = ["code", "used_by", "used_at"]
    search_fields = ["code", "note", "used_by__username"]
    search_help_text = "Tìm theo mã, người được gửi hoặc người đã dùng"
    ordering = ["-created_at"]
    list_select_related = ["used_by"]

    def get_readonly_fields(self, request, obj=None):
        return self.readonly_fields if obj else []

    @admin.display(description="tình trạng", ordering="used_at")
    def status(self, invite):
        if invite.used_at is None:
            return badge("Chưa dùng", "good")
        # Người dùng bị xóa thì mã vẫn tính là đã dùng
        return badge(f"{invite.used_by} đã dùng" if invite.used_by else "Đã dùng", "")

    @admin.display(description="link đăng ký")
    def link(self, invite):
        return copy_button(invite) if invite.used_at is None else None


@admin.register(Post)
class PostAdmin(ShortTitle, admin.ModelAdmin):
    list_display = ["photo", "who", "caption", "location", "likes_received", "comments_received", "created_at"]
    list_display_links = ["photo", "caption"]
    fields = ["large_photo", "caption", "location", "author", "size", "created_at"]
    readonly_fields = ["large_photo", "author", "size", "created_at"]
    search_fields = ["author__username", "caption", "location"]
    search_help_text = "Tìm theo người đăng, chú thích hoặc địa điểm"
    ordering = ["-created_at"]
    list_select_related = ["author"]
    list_per_page = 20

    def has_add_permission(self, request):
        return False

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(like_count=count_of(Like, "post"), comment_count=count_of(Comment, "post"))

    @admin.display(description="ảnh")
    def photo(self, post):
        return picture(post)

    @admin.display(description="ảnh")
    def large_photo(self, post):
        return picture(post, "large")

    @admin.display(description="kích thước")
    def size(self, post):
        return f"{post.width} × {post.height}"

    @admin.display(description="người đăng", ordering="author__username")
    def who(self, post):
        return person(post.author)

    @admin.display(description="thích", ordering="like_count")
    def likes_received(self, post):
        return post.like_count

    @admin.display(description="bình luận", ordering="comment_count")
    def comments_received(self, post):
        return post.comment_count


@admin.register(Comment)
class CommentAdmin(ShortTitle, admin.ModelAdmin):
    list_display = ["text", "who", "photo", "created_at"]
    readonly_fields = ["post", "author", "created_at"]
    search_fields = ["text", "author__username"]
    search_help_text = "Tìm theo nội dung hoặc người viết"
    ordering = ["-created_at"]
    list_select_related = ["author", "post"]
    list_per_page = 50

    def has_add_permission(self, request):
        return False

    @admin.display(description="người viết", ordering="author__username")
    def who(self, comment):
        return person(comment.author)

    @admin.display(description="dưới ảnh")
    def photo(self, comment):
        return format_html('<a href="{}">{}</a>', reverse("admin:feed_post_change", args=[comment.post_id]), picture(comment.post))

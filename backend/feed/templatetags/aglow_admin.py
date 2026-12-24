from datetime import timedelta

from django import template
from django.utils import timezone

from ..admin import dashboard, face

register = template.Library()
register.filter("face", face)

ICONS = {
    "User": "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 19.5c.4-3.3 3.1-5 6.5-5s6.1 1.7 6.5 5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.2 14.9c1.9.7 3.1 2.3 3.3 4.6",
    "Post": "M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5zM4.5 17l4.7-4.3 3.3 3 3.4-3.9 4 4.5M9 9.5h.01",
    "Comment": "M12 20a8 8 0 1 0-7.1-4.3L4 20l4.3-.9A8 8 0 0 0 12 20Z",
    "InviteCode": "M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 15.5zM4.6 7.6 12 13l7.4-5.4",
}


@register.simple_tag(takes_context=True)
def nav_links(context):
    """Menu bên trái, chỉ gồm những mục người này có quyền xem."""
    path = context["request"].path
    models = {m["object_name"]: m for app in context.get("available_apps") or [] for m in app["models"] if m["admin_url"]}
    return [
        {"name": m["name"], "url": m["admin_url"], "icon": icon, "active": path.startswith(m["admin_url"])}
        for key, icon in ICONS.items()
        if (m := models.get(key))
    ]


@register.simple_tag
def overview():
    return dashboard(timezone.now() - timedelta(days=7))

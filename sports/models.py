from django.db import models


class SchoolSchedule(models.Model):
    school_id = models.CharField(max_length=32, unique=True)
    season = models.CharField(max_length=64, blank=True)
    source_url = models.URLField(max_length=512)
    games = models.JSONField(default=list)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.school_id} {self.season} schedule"

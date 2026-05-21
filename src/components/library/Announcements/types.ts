// library/Announcements/types.ts

export interface AnnouncementItem {
  title: string;
  body?: string;
  publishedAt: string;  // ISO 8601 date string
  tags?: string[];
}

export interface AnnouncementsProps {
  limit?: number;
  items?: AnnouncementItem[];
  className?: string;
  emptyMessage?: string;
}

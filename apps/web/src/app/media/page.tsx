'use client';

import { Megaphone } from 'lucide-react';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';

export default function MediaPage() {
  return (
    <ModulePlaceholder
      title="Truyền thông"
      description="Khu vực quản lý nội dung kênh TikTok @_baohiemototoanquoc, Facebook, Zalo và lịch đăng bài. Sẵn sàng để xây dựng chi tiết."
      icon={<Megaphone className="w-6 h-6" />}
    />
  );
}

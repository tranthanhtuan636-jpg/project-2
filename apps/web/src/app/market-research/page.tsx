'use client';

import { TrendingUp } from 'lucide-react';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';

export default function MarketResearchPage() {
  return (
    <ModulePlaceholder
      title="Nghiên cứu thị trường"
      description="Khu vực phân tích nhu cầu bảo hiểm ô tô, đối thủ cạnh tranh và xu hướng từ khóa. Sẵn sàng để xây dựng chi tiết."
      icon={<TrendingUp className="w-6 h-6" />}
    />
  );
}

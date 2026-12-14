'use client';

import { Calculator } from 'lucide-react';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';

export default function QuotesPage() {
  return (
    <ModulePlaceholder
      title="Báo giá"
      description="Khu vực tính nhanh phí TNDS bắt buộc, bảo hiểm thân vỏ và tạo bảng báo giá gửi khách. Sẵn sàng để xây dựng chi tiết."
      icon={<Calculator className="w-6 h-6" />}
    />
  );
}

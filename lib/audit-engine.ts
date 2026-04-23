import { differenceInDays, parseISO, isAfter } from 'date-fns';

export interface AuditFinding {
  type: 'risk' | 'warning' | 'info';
  category: 'financial' | 'household' | 'social' | 'commitment' | 'timeline' | 'documents';
  message: string;
  suggestion: string;
}

export interface CaseData {
  visaType: string;
  milestones: { date: string; type: string }[];
  evidence: { category: string; date?: string }[];
  documents: { type: string; expiryDate?: string }[];
}

/**
 * Deterministic Audit Engine for Australian Migration
 * Runs locally to save AI costs while providing "Smart" insights.
 */
export function runCaseAudit(data: CaseData): AuditFinding[] {
  const findings: AuditFinding[] = [];

  // 1. TIMELINE AUDIT (Rule-based)
  if (data.milestones && data.milestones.length > 0) {
    const sortedMilestones = [...data.milestones].sort((a, b) => 
      parseISO(a.date).getTime() - parseISO(b.date).getTime()
    );

    for (let i = 0; i < sortedMilestones.length - 1; i++) {
      const current = sortedMilestones[i];
      const next = sortedMilestones[i+1];
      const gap = differenceInDays(parseISO(next.date), parseISO(current.date));

      if (gap > 180) { // > 6 months gap
        findings.push({
          type: 'risk',
          category: 'timeline',
          message: `Phát hiện khoảng trống (gap) ${Math.floor(gap/30)} tháng giữa "${current.type}" và "${next.type}".`,
          suggestion: 'Cần bổ sung bằng chứng liên lạc (chat, call log) hoặc giải trình lý do xa cách trong giai đoạn này.'
        });
      }
    }
  }

  // 2. PARTNER VISA - 4 PILLARS AUDIT
  if (data.visaType === 'partner') {
    const categories = data.evidence.map(e => e.category);
    
    if (!categories.includes('financial')) {
      findings.push({
        type: 'risk',
        category: 'financial',
        message: 'Thiếu hoàn toàn bằng chứng về khía cạnh Tài chính (Financial).',
        suggestion: 'Cần bổ sung tài khoản chung, hóa đơn chung hoặc bằng chứng chuyển tiền qua lại.'
      });
    }

    if (!categories.includes('household')) {
      findings.push({
        type: 'warning',
        category: 'household',
        message: 'Bằng chứng về phân chia việc nhà và sắp xếp cuộc sống (Household) còn yếu.',
        suggestion: 'Nên bổ sung thư từ gửi về cùng địa chỉ hoặc bản tường trình về việc chia sẻ chi phí sinh hoạt.'
      });
    }

    if (!categories.includes('social')) {
      findings.push({
        type: 'warning',
        category: 'social',
        message: 'Khía cạnh Xã hội (Social) cần thêm minh chứng.',
        suggestion: 'Bổ sung ảnh chụp chung với gia đình/bạn bè hai bên, thiệp mời đám cưới hoặc vé du lịch chung.'
      });
    }
  }

  // 3. DOCUMENT EXPIRY & LOGIC
  const now = new Date();
  data.documents.forEach(doc => {
    if (doc.expiryDate) {
      const expiry = parseISO(doc.expiryDate);
      const daysToExpiry = differenceInDays(expiry, now);
      
      if (daysToExpiry < 90 && daysToExpiry > 0) {
        findings.push({
          type: 'warning',
          category: 'documents',
          message: `Tài liệu "${doc.type}" sắp hết hạn trong ${daysToExpiry} ngày.`,
          suggestion: 'Liên hệ khách hàng để chuẩn bị gia hạn hoặc xin cấp mới.'
        });
      } else if (daysToExpiry <= 0) {
        findings.push({
          type: 'risk',
          category: 'documents',
          message: `Tài liệu "${doc.type}" đã hết hạn.`,
          suggestion: 'Yêu cầu khách hàng cung cấp bản mới ngay lập tức.'
        });
      }
    }
  });

  // 4. PRE-SUBMISSION LOGIC
  const hasAFP = data.documents.some(d => d.type.toLowerCase().includes('afp') || d.type.toLowerCase().includes('police'));
  if (!hasAFP && data.visaType === 'partner') {
    findings.push({
      type: 'info',
      category: 'documents',
      message: 'Chưa thấy lý lịch tư pháp (AFP) của Sponsor.',
      suggestion: 'Sponsor cần xin AFP sớm vì thời gian xử lý có thể kéo dài.'
    });
  }

  return findings;
}

/**
 * Regex-based Quick Extraction for S56 Letters
 * Reduces reliance on AI for standard document requests.
 */
export function extractTasksLocal(text: string): { task: string; deadline?: string }[] {
  const tasks: { task: string; deadline?: string }[] = [];
  const lines = text.split('\n');

  // Common DHA Patterns
  const patterns = [
    { regex: /police\s+check|character\s+requirement|lý\s+lịch\s+tư\s+pháp|afp/i, label: 'Cung cấp lý lịch tư pháp (Police Check)' },
    { regex: /medical\s+examination|health\s+requirement|khám\s+sức\s+khỏe|khám\s+sức\s+khoẻ/i, label: 'Thực hiện khám sức khỏe (Medical)' },
    { regex: /form\s+80/i, label: 'Hoàn thành Form 80' },
    { regex: /form\s+1221/i, label: 'Hoàn thành Form 1221' },
    { regex: /relationship\s+statement|statutory\s+declaration|tường\s+trình\s+mối\s+quan\s+hệ|tường\s+trình/i, label: 'Bổ sung bản tường trình mối quan hệ' },
    { regex: /identity\s+document|passport|hộ\s+chiếu|cmnd|cccd|căn\s+cước/i, label: 'Cập nhật tài liệu định danh (Passport/ID)' },
    { regex: /birth\s+certificate|giấy\s+khai\s+sinh/i, label: 'Cung cấp giấy khai sinh' },
    { regex: /marriage\s+certificate|đăng\s+ký\s+kết\s+hôn/i, label: 'Cung cấp giấy đăng ký kết hôn' },
    { regex: /financial|bank\s+statement|sao\s+kê|tài\s+chính|hóa\s+đơn/i, label: 'Bổ sung bằng chứng tài chính (Financial)' },
  ];

  // Try to find a global deadline
  let globalDeadline: string | undefined;
  const deadlineMatch = text.match(/within\s+(\d+)\s+days/i);
  if (deadlineMatch) {
    globalDeadline = deadlineMatch[1] + ' days';
  }

  patterns.forEach(p => {
    if (p.regex.test(text)) {
      tasks.push({ task: p.label, deadline: globalDeadline });
    }
  });

  return tasks;
}

export function extractTimelineLocal(text: string): { date: string; title: string; desc: string; type: 'milestone' }[] {
  const events: { date: string; title: string; desc: string; type: 'milestone' }[] = [];
  const lines = text.split(/[.\n]/);

  // Match dates like "DD/MM/YYYY", "MM/YYYY", "Jan 2020", "2020-01-01"
  const dateRegex = /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4}|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\b\d{4}\b)\b/i;

  const keywords = [
    { regex: /met|gặp/i, title: 'First Met / Lần đầu gặp' },
    { regex: /date|dating|official|yêu|quen/i, title: 'Officially Dating / Chính thức yêu' },
    { regex: /move|live|sống chung|chuyển đến/i, title: 'Moved In / Sống chung' },
    { regex: /engage|propose|cầu hôn/i, title: 'Engaged / Cầu hôn' },
    { regex: /marr|wed|kết hôn|cưới/i, title: 'Married / Kết hôn' },
    { regex: /travel|trip|du lịch|bay/i, title: 'Travel / Du lịch' },
    { regex: /bank|account|tài khoản chung/i, title: 'Joint Account / Tài khoản chung' },
    { regex: /lease|rent|thuê nhà/i, title: 'Joint Lease / Thuê nhà chung' }
  ];

  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) return;

    const dateMatch = trimmed.match(dateRegex);
    if (dateMatch) {
      let rawDate = dateMatch[0];
      // Basic normalization attempt
      let parsedDate = rawDate;
      if (/^\d{4}$/.test(rawDate)) {
        parsedDate = `${rawDate}-01-01`; // Default to Jan 1st of that year if only year is found
      }

      let matchedTitle = "Event / Sự kiện";
      for (const kw of keywords) {
        if (kw.regex.test(trimmed)) {
          matchedTitle = kw.title;
          break;
        }
      }

      events.push({
        date: parsedDate,
        title: matchedTitle,
        desc: trimmed,
        type: 'milestone'
      });
    }
  });

  return events;
}

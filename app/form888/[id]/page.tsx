'use client';

import { use, useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ChevronRight, Save, Shield, User, Info } from 'lucide-react';
import localforage from 'localforage';
import { cn } from '@/lib/utils';

type WitnessRecord = { 
  fullName: string; dateOfBirth: string; relationship: string; occupation: string; yearsKnown: string; address: string; phone: string; email: string; 
  q_isCitizenOrPr?: string;
  q_howKnownApplicant?: string;
  q_howKnownSponsor?: string;
  q_frequencyContact?: string;
  q_jointActivities?: string;
  q_whyGenuine?: string;
  q_otherMatters?: string;
  aiDraftQ3?: string;
  aiDraftQ4?: string;
  aiDraftQ5?: string;
};

// ... existing basic component copy from form
function Field({ label, value, onChange, hint, type = "text" }: { label: string, value: string, onChange: (v: string) => void, hint?: string, type?: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13px] font-semibold text-[#1e293b] leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 block">
        {label}
        {hint && <span className="block text-[11px] font-normal text-[#64748b] mt-1">{hint}</span>}
      </label>
      <input type={type} value={value || ''} onChange={e => onChange(e.target.value)} className="flex h-10 w-full rounded-md border border-[#cbd5e1] focus:border-[#2C3E50] bg-transparent px-3 py-2 text-sm placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#2C3E50]/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all font-medium" />
    </div>
  )
}

function TextAreaField({ label, value, onChange, placeholder, hint }: { label: string, value: string, onChange: (v: string) => void, placeholder?: string, hint?: string }) {
  return (
    <div className="space-y-1.5 col-span-1 lg:col-span-2">
      <label className="text-[13px] font-semibold text-[#1e293b] leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 block">
        {label}
        {hint && <span className="block text-[11px] font-normal text-[#64748b] mt-1">{hint}</span>}
      </label>
      <textarea value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="flex min-h-[120px] w-full rounded-md border border-[#cbd5e1] focus:border-[#2C3E50] bg-transparent px-3 py-2 text-sm placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#2C3E50]/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all font-medium resize-y" />
    </div>
  )
}

function SelectField({ label, value, onChange, options, hint }: { label: string, value: string, onChange: (v: string) => void, options: {label: string, value: string}[], hint?: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13px] font-semibold text-[#1e293b] leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 block">
        {label}
        {hint && <span className="block text-[11px] font-normal text-[#64748b] mt-1">{hint}</span>}
      </label>
      <select 
        value={value || ''} 
        onChange={e => onChange(e.target.value)} 
        className="flex h-10 w-full rounded-md border border-[#cbd5e1] focus:border-[#2C3E50] bg-transparent px-3 py-2 text-sm placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#2C3E50]/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all font-medium"
      >
        <option value="" disabled>-- Vui lòng chọn (Please select) --</option>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

function Form888Content({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const wIndexStr = searchParams.get('witnessIdx');
  const wIndex = wIndexStr ? parseInt(wIndexStr, 10) : 0;

  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(1);
  const [witness, setWitness] = useState<WitnessRecord | null>(null);
  const [appData, setAppData] = useState<any>(null); // To save back

  const totalTabs = 2;

  useEffect(() => {
    localforage.getItem(`case_${id}_appdata`).then((data: any) => {
      if (data && data.relationshipInfo && data.relationshipInfo.witnesses && data.relationshipInfo.witnesses[wIndex]) {
        setAppData(data);
        setWitness(data.relationshipInfo.witnesses[wIndex]);
      } else {
        alert("Link không tồn tại hoặc dữ liệu nhân chứng bị sai lệch.");
      }
      setIsLoading(false);
    }).catch(err => {
      console.error(err);
      setIsLoading(false);
    });
  }, [id, wIndex]);

  const saveToStorage = (updatedWitness: WitnessRecord) => {
    if(!appData) return;
    const newData = {...appData};
    newData.relationshipInfo.witnesses[wIndex] = updatedWitness;
    setAppData(newData);
    localforage.setItem(`case_${id}_appdata`, newData).then(() => {
    }).catch(console.error);
  };

  const update = (key: keyof WitnessRecord, val: string) => {
    if (!witness) return;
    const updated = { ...witness, [key]: val };
    setWitness(updated);
    saveToStorage(updated);
  };

  const handleExportOffline = () => {
    if (!witness) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(witness, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `form888_${witness.fullName?.replace(/\s+/g, '_') || 'witness'}_offline.json`);
    document.body.appendChild(downloadAnchorNode); 
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#27AE60]"></div></div>;

  if (!witness) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8]">
      <div className="bg-white p-8 rounded-xl shadow text-center max-w-md">
        <h2 className="text-xl font-bold text-red-500 mb-2">Lỗi / Error</h2>
        <p className="text-gray-600">Không tìm thấy dữ liệu nhân chứng. Vui lòng kiểm tra lại đường link.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col md:flex-row font-sans">
      
      {/* Sidebar Progress (Desktop) */}
      <div className="md:w-72 bg-[#2C3E50] text-white flex-shrink-0 relative overflow-hidden hidden md:block">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
        <div className="p-8 relative z-10">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#27AE60] to-[#2ECC71] flex items-center justify-center shadow-lg">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-[16px] leading-tight">Form 888</h1>
              <div className="text-[11px] text-[#AAB7B8] uppercase tracking-wider">Witness Declaration</div>
            </div>
          </div>
          
          <div className="space-y-6 relative before:absolute before:inset-0 before:ml-[13px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-[#4F6275] before:to-transparent">
            {[{num: 1, title: 'Personal Details\n(Thông tin cá nhân)'}, {num: 2, title: 'Questionnaire\n(Bảng câu hỏi)'}].map((step) => {
              const isActive = activeTab === step.num;
              const isPast = activeTab > step.num;
              return (
                <div key={step.num} className="relative flex items-center gap-4 cursor-pointer group" onClick={() => setActiveTab(step.num)}>
                  <div className={cn("flex items-center justify-center w-7 h-7 rounded-full shrink-0 z-10 transition-all duration-300",
                    isActive ? "bg-[#27AE60] shadow-[0_0_15px_rgba(39,174,96,0.5)] border-2 border-[#2ECC71]" :
                    isPast ? "bg-[#27AE60] border-2 border-[#27AE60]" : "bg-[#34495E] border-2 border-[#4F6275] group-hover:border-[#27AE60]"
                  )}>
                    {isPast ? <CheckCircle2 className="w-4 h-4 text-white" /> : <span className="text-[12px] font-bold text-white">{step.num}</span>}
                  </div>
                  <div className={cn("text-[13px] font-bold whitespace-pre-line transition-colors", isActive ? "text-white" : "text-[#7F8C8D] group-hover:text-[#BDC3C7]")}>
                    {step.title}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Mobile Header */}
        <div className="md:hidden bg-[#2C3E50] p-4 flex items-center justify-between text-white shrink-0 sticky top-0 z-50 shadow-md">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#27AE60] flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-[14px]">Form 888</div>
              <div className="text-[10px] text-[#AAB7B8]">Witness Declaration</div>
            </div>
          </div>
          <div className="text-[12px] font-bold bg-[#34495E] px-3 py-1.5 rounded-full border border-[#4F6275]">
            Bước {activeTab}/{totalTabs}
          </div>
        </div>

        {/* Scrollable Form Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 relative w-full selection:bg-[#27AE60] selection:text-white">
          <div className="max-w-3xl mx-auto pb-24">
            
            <div className="mb-6">
              <h2 className="text-[22px] font-extrabold text-[#2C3E50] flex items-center gap-2">
                Xin chào, {witness.fullName}
              </h2>
              <p className="text-[14px] text-[#7F8C8D] mt-1">
                Đây là form thu thập thông tin để hỗ trợ viết <strong>Mẫu đơn 888 (Statutory Declaration)</strong> cho hồ sơ visa của người mà bạn bảo lãnh hoặc quen biết. Bạn chỉ cần trả lời chân thật, ngắn gọn bằng tiếng Việt hoặc tiếng Anh. Luật sư/AI sẽ giúp biên dịch và sắp xếp lại form cho bạn.
              </p>
            </div>

            <div className="bg-[#FFFFFF] rounded-xl border border-[#DCDDE1] p-5 shadow-[0_2px_4px_rgba(0,0,0,0.02)] space-y-6">
              {activeTab === 1 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="font-bold text-[14px] text-[#27AE60] border-b border-[#DCDDE1] pb-2 uppercase tracking-wide flex items-center gap-2">
                    <User className="w-4 h-4" /> THÔNG TIN CÁ NHÂN (PERSONAL DETAILS)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Full Name (Họ và tên)" value={witness.fullName} onChange={v => update('fullName', v)} />
                    <Field label="Date of Birth (Ngày sinh)" value={witness.dateOfBirth} onChange={v => update('dateOfBirth', v)} />
                    <Field label="Occupation (Nghề nghiệp)" value={witness.occupation} onChange={v => update('occupation', v)} />
                    <Field label="Phone (SĐT)" value={witness.phone} onChange={v => update('phone', v)} />
                    <div className="col-span-1 md:col-span-2">
                      <Field label="Email" value={witness.email} onChange={v => update('email', v)} type="email"/>
                    </div>
                    <div className="col-span-1 md:col-span-2">
                      <Field label="Current Address (Địa chỉ thường trú tính cả mã bưu điện)" value={witness.address} onChange={v => update('address', v)} />
                    </div>
                    <div className="col-span-1 md:col-span-2 mt-2">
                      <SelectField 
                        label="Visa Status (Tình trạng Visa Úc của bạn)" 
                        hint="Chỉ Công dân Úc hoặc Thường trú nhân (PR) mới được làm nhân chứng Form 888"
                        options={[{label: 'Công dân Úc (Australian Citizen)', value: 'Citizen'}, {label: 'Thường trú nhân (Permanent Resident)', value: 'PR'}, {label: 'Khác (Other)', value: 'Other'}]}
                        value={witness.q_isCitizenOrPr || ''}
                        onChange={v => update('q_isCitizenOrPr', v)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 2 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="font-bold text-[14px] text-[#27AE60] border-b border-[#DCDDE1] pb-2 uppercase tracking-wide flex items-center gap-2">
                    <Info className="w-4 h-4" /> BẢNG CÂU HỎI (QUESTIONNAIRE)
                  </div>
                  
                  <div className="p-4 bg-yellow-50 text-yellow-800 rounded-lg text-sm border border-yellow-200 mb-4">
                    Lưu ý: Bạn có thể trả lời bằng <strong>Tiếng Việt</strong> một cách tự nhiên. Dựa trên câu trả lời của bạn, hệ thống AI sẽ viết lại thành 3 đoạn văn chuẩn bằng Tiếng Anh để điền vào Form 888 (Questions 3, 4, 5).
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <TextAreaField 
                      label="1. Bạn quen biết Đương đơn (Applicant) như thế nào?" 
                      hint="Kể rõ bạn gặp ở đâu, thời gian nào, hoàn cảnh quen biết..."
                      placeholder="VD: Tôi quen bạn A từ hồi học đại học RMIT năm 2018..."
                      value={witness.q_howKnownApplicant || ''} 
                      onChange={v => update('q_howKnownApplicant', v)} 
                    />
                    <TextAreaField 
                      label="2. Bạn quen biết Người bảo lãnh (Sponsor) như thế nào?" 
                      hint="Kể rõ bạn gặp ở đâu, thời gian nào..."
                      placeholder="VD: Tôi gặp a B lần đầu tiên trong tiệc sinh nhật của A vào tháng 5/2019..."
                      value={witness.q_howKnownSponsor || ''} 
                      onChange={v => update('q_howKnownSponsor', v)} 
                    />
                    <TextAreaField 
                      label="3. Mức độ liên lạc của bạn với họ ra sao?" 
                      hint="Thường xuyên gặp mặt, gọi điện thoại, nhắn tin hay không?"
                      placeholder="VD: Chúng tôi thường gặp nhau đi ăn vào cuối tuần, và hay nhắn tin trong group chat..."
                      value={witness.q_frequencyContact || ''} 
                      onChange={v => update('q_frequencyContact', v)} 
                    />
                    <TextAreaField 
                      label="4. Hãy kể một vài hoạt động chung bạn từng trải qua với họ?" 
                      hint="Ví dụ chuyến du lịch chung, sinh nhật, tiệc tùng, dã ngoại..."
                      placeholder="VD: Hè năm ngoái chúng tôi cùng đi roadtrip đến Tasmania. A và B rất vui vẻ và hay chăm sóc nhau..."
                      value={witness.q_jointActivities || ''} 
                      onChange={v => update('q_jointActivities', v)} 
                    />
                    <TextAreaField 
                      label="5. Tại sao bạn tin mối quan hệ này là thật và tiếp diễn?" 
                      hint="(Tương ứng với Question 4 của form 888). Kể về sự quan tâm, chia sẻ chi tiêu, kế hoạch tương lai..."
                      placeholder="VD: Tôi thấy họ thực sự yêu thương nhau. Cả hai đã mua chung nhà và lên kế hoạch sinh con..."
                      value={witness.q_whyGenuine || ''} 
                      onChange={v => update('q_whyGenuine', v)} 
                    />
                    <TextAreaField 
                      label="6. Bạn có ý kiến gì khác muốn bổ sung ủng hộ họ không?" 
                      hint="(Tương ứng với Question 5). Có thể để trống nếu không có."
                      placeholder="VD: Tôi xin cam đoan những gì tôi ghi là sự thật..."
                      value={witness.q_otherMatters || ''} 
                      onChange={v => update('q_otherMatters', v)} 
                    />
                  </div>
                </div>
              )}
            </div>
            
            {/* Navigation Actions */}
            <div className="flex items-center justify-between mt-8 sticky bottom-0 bg-[#F4F6F8] py-4 border-t border-[#DCDDE1] z-40">
              {activeTab > 1 ? (
                 <button onClick={() => setActiveTab(activeTab - 1)} className="px-5 py-2.5 rounded-lg border border-[#DCDDE1] text-[#7F8C8D] font-bold text-[13px] hover:bg-white hover:text-[#2C3E50] transition-colors">
                   Quay lại (Back)
                 </button>
              ) : <div></div>}
              
              {activeTab < totalTabs ? (
                <button onClick={() => setActiveTab(activeTab + 1)} className="px-5 py-2.5 rounded-lg bg-[#2C3E50] text-white font-bold text-[13px] hover:bg-[#1A252F] transition-colors flex items-center gap-2 shadow-md">
                  Tiếp theo (Next) <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <button onClick={handleExportOffline} className="px-5 py-2.5 rounded-lg border border-[#DCDDE1] text-[#2C3E50] font-bold text-[13px] hover:bg-gray-50 transition-colors flex items-center gap-2">
                    Tải File Offline (.json)
                  </button>
                  <button onClick={() => alert("Cảm ơn bạn! Thông tin đã được tự động lưu lại. Vui lòng báo cho người gửi link biết bạn đã điền xong.")} className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#27AE60] to-[#2ECC71] text-white font-bold text-[13px] hover:shadow-lg hover:shadow-[#27AE60]/30 transition-all flex items-center gap-2 transform hover:-translate-y-0.5">
                    <Save className="w-4 h-4" /> Hoàn thành gửi đi (Submit)
                  </button>
                </div>
              )}
            </div>

          </div>
        </main>
      </div>
    </div>
  );
}

export default function Form888Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<div className="p-8 text-center bg-[#F4F6F8] min-h-screen grid place-items-center">Loading...</div>}>
      <Form888Content id={id} />
    </Suspense>
  );
}

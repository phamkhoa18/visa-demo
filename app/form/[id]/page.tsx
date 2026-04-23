'use client';

import { use, useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Shield, CheckCircle2, ChevronRight, Save, Trash2, Plus } from 'lucide-react';
import localforage from 'localforage';
import { cn } from '@/lib/utils';

type InAustraliaRecord = { arrivalDate: string; visaName: string; visaExpiryDate: string; conditionOrNotes: string; };
type AddressHistoryRecord = { address: string; dateFrom: string; dateTo: string; };
type FamilyMemberRecord = { relationship: string; fullName: string; dateOfBirth: string; countryOfBirth: string; maritalStatus: string; };
type PreviousRelationshipRecord = { fullName: string; dateOfBirth: string; startDate: string; endDate: string; howAndWhyEnded: string; numberOfChildren: string; wasSponsoredOrSponsoring: string; sponsorshipType: string; sponsorshipLodgedLocation: string; sponsorshipLodgedDate: string; visaGrantDate: string; };
type TravelRecord = { country: string; dateFrom: string; dateTo: string; reason: string; };
type VisaRefusalRecord = { country: string; visaType: string; date: string; reason: string; };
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

type PersonDetails = {
  familyName: string;
  givenNames: string;
  otherNames: string;
  sex: string;
  dateOfBirth: string;
  placeOfBirth: string;
  occupation: string;
  address: string;
  temporaryAddress: string;
  mobile: string;
  email: string;
  passportNumber: string;
  passportIssueDate: string;
  passportExpiryDate: string;
  passportIssuePlace: string;
  nationalId: string;
  nationalIdIssueDate: string;
  nationalIdIssuePlace: string;
  driverLicenseNumber?: string;
  driverLicenseState?: string;
  driverLicenseExpiry?: string;
  medicareNumber?: string;
  medicareReferenceNumber?: string;
  medicareExpiry?: string;
  inAustraliaDetails: InAustraliaRecord[];
  previousAddresses: AddressHistoryRecord[];
  fatherDetails: FamilyMemberRecord;
  motherDetails: FamilyMemberRecord;
  siblingsDetails: FamilyMemberRecord[];
  childrenDetails: FamilyMemberRecord[];
  previousRelationships: PreviousRelationshipRecord[];
  travelHistory: TravelRecord[];
  visaRefusals: VisaRefusalRecord[];
  criminalOffences: string;
  healthIssues: string;
};

type RelationshipInfo = {
  firstMetDate: string;
  firstMetLocation: string;
  engagementDate: string;
  engagementLocation: string;
  marriageRegistrationDate: string;
  marriageRegistrationLocation: string;
  weddingCelebrationDate: string;
  weddingCelebrationLocation: string;
  witnesses: WitnessRecord[];
};

type ApplicationData = {
  applicant: PersonDetails;
  sponsor: PersonDetails;
  dependants: PersonDetails[];
  relationshipInfo: RelationshipInfo;
};

const defaultPerson: PersonDetails = {
  familyName: '', givenNames: '', otherNames: '', sex: '', dateOfBirth: '', placeOfBirth: '', occupation: '',
  address: '', temporaryAddress: '', mobile: '', email: '',
  passportNumber: '', passportIssueDate: '', passportExpiryDate: '', passportIssuePlace: '',
  nationalId: '', nationalIdIssueDate: '', nationalIdIssuePlace: '',
  driverLicenseNumber: '', driverLicenseState: '', driverLicenseExpiry: '',
  medicareNumber: '', medicareReferenceNumber: '', medicareExpiry: '',
  inAustraliaDetails: [], 
  previousAddresses: [], 
  fatherDetails: { relationship: 'Father', fullName: '', dateOfBirth: '', countryOfBirth: '', maritalStatus: '' }, 
  motherDetails: { relationship: 'Mother', fullName: '', dateOfBirth: '', countryOfBirth: '', maritalStatus: '' }, 
  siblingsDetails: [], 
  childrenDetails: [],
  previousRelationships: [], travelHistory: [], visaRefusals: [], 
  criminalOffences: '', healthIssues: ''
};

const defaultRelationship: RelationshipInfo = {
  firstMetDate: '', firstMetLocation: '', engagementDate: '', engagementLocation: '',
  marriageRegistrationDate: '', marriageRegistrationLocation: '',
  weddingCelebrationDate: '', weddingCelebrationLocation: '', witnesses: []
};

function Field({ label, value, onChange, hint }: { label: string, value: string, onChange: (v: string) => void, hint?: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13px] font-semibold text-[#1e293b] leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 block">
        {label}
        {hint && <span className="block text-[11px] font-normal text-[#64748b] mt-1">{hint}</span>}
      </label>
      <input 
        type="text" 
        value={value || ''} 
        onChange={e => onChange(e.target.value)} 
        className="flex h-10 w-full rounded-md border border-[#cbd5e1] focus:border-[#2C3E50] bg-transparent px-3 py-2 text-sm placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#2C3E50]/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all font-medium" 
      />
    </div>
  );
}

function TextAreaField({ label, value, onChange, placeholder, hint }: { label: string, value: string, onChange: (v: string) => void, placeholder?: string, hint?: string }) {
  return (
    <div className="space-y-1.5 col-span-1 md:col-span-2">
      <label className="text-[13px] font-semibold text-[#1e293b] leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 block">
        {label}
        {hint && <span className="block text-[11px] font-normal text-[#64748b] mt-1">{hint}</span>}
      </label>
      <textarea value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="flex min-h-[100px] w-full rounded-md border border-[#cbd5e1] focus:border-[#2C3E50] bg-transparent px-3 py-2 text-sm placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#2C3E50]/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all font-medium resize-y" />
    </div>
  );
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
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function DynamicList<T>({ 
  title, description, items, defaultItem, renderRow, onChange, addLabel 
}: { 
  title: string; description?: string; items: T[]; defaultItem: T; renderRow: (item: T, update: (newItem: T) => void) => React.ReactNode; onChange: (items: T[]) => void; addLabel?: string;
}) {
  return (
    <div className="space-y-3 p-4 border border-[#E2E8F0] bg-[#F8FAFC] rounded-lg col-span-1 md:col-span-2 shadow-sm">
       <div>
         <h5 className="font-semibold text-[13px] text-[#34495E] flex items-center gap-2">
           {title}
         </h5>
         {description && <p className="text-[11px] text-[#7F8C8D] mt-1">{description}</p>}
       </div>
       {(Array.isArray(items) ? items : []).map((item, idx) => (
         <div key={idx} className="relative bg-white p-4 border border-[#DCDDE1] rounded-lg pr-12 animate-in fade-in slide-in-from-top-2">
            <button 
              onClick={() => onChange((Array.isArray(items) ? items : []).filter((_, i) => i !== idx))} 
              className="absolute top-3 right-3 text-[#E74C3C] p-1.5 hover:bg-red-50 rounded transition-colors"
              title="Xoá mục này / Delete item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {renderRow(item, (newItem) => { const newArr = [...(Array.isArray(items) ? items : [])]; newArr[idx] = newItem; onChange(newArr); })}
            </div>
         </div>
       ))}
       <button onClick={() => onChange([...(Array.isArray(items) ? items : []), defaultItem])} className="text-[13px] font-bold text-[#3498DB] flex items-center gap-1.5 hover:text-[#2980B9] bg-white border border-[#DCDDE1] px-3 py-1.5 rounded shadow-sm w-fit transition-colors">
         <Plus className="w-4 h-4" /> {addLabel || 'Thêm mục mới (Add new item)'}
       </button>
    </div>
  );
}

function PersonForm({ data, onChange, title, type }: { data: PersonDetails, onChange: (d: PersonDetails) => void, title: string, type?: 'applicant' | 'sponsor' | 'dependant' }) {
  const update = (key: keyof PersonDetails, val: string) => onChange({ ...data, [key]: val });
  return (
    <div className="bg-[#FFFFFF] rounded-xl border border-[#DCDDE1] p-5 shadow-sm space-y-6 mb-6">
      <div className="font-bold text-[16px] text-[#2C3E50] border-b border-[#DCDDE1] pb-2 uppercase tracking-wide">{title}</div>
      
      {/* 1. Basic Details */}
      <div className="space-y-3">
        <h4 className="text-[14px] font-bold text-[#E67E22]">1. Thông tin cá nhân (Personal Details)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Family Name (Họ)" hint="Ghi đúng như trên hộ chiếu" value={data.familyName} onChange={v => update('familyName', v)} />
          <Field label="Given Names (Tên đệm & Tên)" value={data.givenNames} onChange={v => update('givenNames', v)} />
          <Field label="Other Names (Tên gọi khác)" hint="Tên hay gọi, tên tiếng anh..." value={data.otherNames} onChange={v => update('otherNames', v)} />
          <Field label="Sex (Giới tính)" hint="Male / Female" value={data.sex} onChange={v => update('sex', v)} />
          <Field label="Date of Birth (Ngày sinh)" value={data.dateOfBirth} onChange={v => update('dateOfBirth', v)} />
          <Field label="Place of Birth (Nơi sinh)" hint="Tỉnh/Thành phố, Quốc gia" value={data.placeOfBirth} onChange={v => update('placeOfBirth', v)} />
          <Field label="Occupation (Nghề nghiệp hiện tại)" value={data.occupation} onChange={v => update('occupation', v)} />
        </div>
      </div>

      {/* 2. Contact Details */}
      <div className="space-y-3 border-t border-[#F2F4F4] pt-4">
        <h4 className="text-[14px] font-bold text-[#3498DB]">2. Liên hệ (Contact Details)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Mobile (Điện thoại)" value={data.mobile} onChange={v => update('mobile', v)} />
          <Field label="Email" value={data.email} onChange={v => update('email', v)} />
          <Field label="Current Residential Address (Địa chỉ thường trú)" hint="Địa chỉ hiện tại đang sinh sống" value={data.address} onChange={v => update('address', v)} />
          <Field label="Temporary Address (Địa chỉ tạm trú)" hint="Nếu đang ở tạm nơi khác" value={data.temporaryAddress} onChange={v => update('temporaryAddress', v)} />
        </div>
      </div>

      {/* 3. Identity Documents */}
      <div className="space-y-3 border-t border-[#F2F4F4] pt-4">
        <h4 className="text-[14px] font-bold text-[#9B59B6]">3. Giấy tờ tuỳ thân (Identity Documents)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {type !== 'sponsor' && (
            <>
              <Field label="National ID (Số CMND/CCCD)" value={data.nationalId} onChange={v => update('nationalId', v)} />
              <div className="grid grid-cols-2 gap-2">
                <Field label="Issue Date (Ngày cấp)" value={data.nationalIdIssueDate} onChange={v => update('nationalIdIssueDate', v)} />
                <Field label="Place (Nơi cấp)" value={data.nationalIdIssuePlace} onChange={v => update('nationalIdIssuePlace', v)} />
              </div>
            </>
          )}
          {type === 'sponsor' && (
            <>
              <Field label="Driver License (Bằng lái xe)" hint="Số bằng lái" value={data.driverLicenseNumber || ''} onChange={v => update('driverLicenseNumber', v)} />
              <div className="grid grid-cols-2 gap-2">
                <Field label="State (Bang cấp)" value={data.driverLicenseState || ''} onChange={v => update('driverLicenseState', v)} />
                <Field label="Expiry (Ngày hết hạn)" value={data.driverLicenseExpiry || ''} onChange={v => update('driverLicenseExpiry', v)} />
              </div>
              <Field label="Medicare Number (Số thẻ medicare)" value={data.medicareNumber || ''} onChange={v => update('medicareNumber', v)} />
              <div className="grid grid-cols-2 gap-2">
                <Field label="Ref Number (Số thứ tự trên thẻ)" value={data.medicareReferenceNumber || ''} onChange={v => update('medicareReferenceNumber', v)} />
                <Field label="Expiry Date (Ngày hết hạn)" value={data.medicareExpiry || ''} onChange={v => update('medicareExpiry', v)} />
              </div>
            </>
          )}
          <Field label="Passport Number (Số hộ chiếu)" value={data.passportNumber} onChange={v => update('passportNumber', v)} />
          <div className="grid grid-cols-3 gap-2">
            <Field label="Issue Date" value={data.passportIssueDate} onChange={v => update('passportIssueDate', v)} />
            <Field label="Expiry Date" value={data.passportExpiryDate} onChange={v => update('passportExpiryDate', v)} />
            <Field label="Issue Place" value={data.passportIssuePlace} onChange={v => update('passportIssuePlace', v)} />
          </div>
        </div>
      </div>

      {/* 4. History and Background */}
      <div className="space-y-4 border-t border-[#F2F4F4] pt-4">
        <h4 className="text-[14px] font-bold text-[#E74C3C]">4. Lịch sử & Khai báo (History & Declarations)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {type !== 'sponsor' && (
            <DynamicList 
              title="In Australia Details (Chi tiết nếu đang ở Úc)" 
              description="Khai báo thông tin các visa/lịch sử lưu trú nếu bạn đang ở Úc (điền từng dòng visa mà bạn đã trải qua)"
              addLabel="Thêm lịch sử/Visa ở Úc"
              items={data.inAustraliaDetails} 
              defaultItem={{arrivalDate: '', visaName: '', visaExpiryDate: '', conditionOrNotes: ''}} 
              onChange={v => update('inAustraliaDetails', v as any)} 
              renderRow={(item, act) => (
              <>
                <Field label="Arrival Date (Ngày đến Úc)" value={item.arrivalDate} onChange={v => act({...item, arrivalDate: v})} />
                <Field label="Visa Name (Tên visa)" value={item.visaName} onChange={v => act({...item, visaName: v})} />
                <Field label="Visa Expiry Date (Ngày hết hạn visa)" value={item.visaExpiryDate} onChange={v => act({...item, visaExpiryDate: v})} />
                <div className="col-span-1 lg:col-span-3">
                   <Field label="Conditions/Notes (Ghi chú ra vào/Điều kiện)" value={item.conditionOrNotes} onChange={v => act({...item, conditionOrNotes: v})} />
                </div>
              </>
            )} />
          )}
          
          <DynamicList 
            title="Previous Addresses (Lịch sử cư trú 10 năm qua)" 
            description="Kê khai toàn bộ địa chỉ bạn từng sống trong 10 năm gần nhất. Cứ mỗi địa chỉ lại bấm thêm mới."
            addLabel="Thêm địa chỉ từng sống"
            items={data.previousAddresses} 
            defaultItem={{address: '', dateFrom: '', dateTo: ''}} 
            onChange={v => update('previousAddresses', v as any)} 
            renderRow={(item, act) => (
            <>
              <div className="col-span-1 lg:col-span-3">
                 <Field label="Address (Địa chỉ)" value={item.address} onChange={v => act({...item, address: v})} />
              </div>
              <Field label="Date From (Từ ngày)" value={item.dateFrom} onChange={v => act({...item, dateFrom: v})} />
              <Field label="Date To (Đến ngày)" value={item.dateTo} onChange={v => act({...item, dateTo: v})} />
            </>
          )} />

          <div className="space-y-3 p-4 border border-[#E2E8F0] bg-[#F8FAFC] rounded-lg col-span-1 lg:col-span-2 shadow-sm">
             <div>
               <h5 className="font-semibold text-[13px] text-[#34495E] flex items-center gap-2">
                 Father & Mother Details (Thông tin Cha & Mẹ)
               </h5>
               <p className="text-[11px] text-[#7F8C8D] mt-1">Khai báo thông tin chi tiết về cha và mẹ của bạn.</p>
             </div>
             <div className="bg-white p-4 border border-[#DCDDE1] rounded-lg mb-4">
                <h6 className="font-bold text-[12px] text-[#2F3640] mb-3">Thông tin Cha (Father)</h6>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="col-span-1 lg:col-span-2">
                       <Field label="Full Name (Họ và Tên)" value={data.fatherDetails?.fullName ?? ''} onChange={v => update('fatherDetails', {...(data.fatherDetails||{}), fullName: v, relationship: 'Father'} as any)} />
                    </div>
                    <Field label="Date of Birth (Ngày sinh)" value={data.fatherDetails?.dateOfBirth ?? ''} onChange={v => update('fatherDetails', {...(data.fatherDetails||{}), dateOfBirth: v} as any)} />
                    <Field label="Country of Birth (Quốc gia sinh)" value={data.fatherDetails?.countryOfBirth ?? ''} onChange={v => update('fatherDetails', {...(data.fatherDetails||{}), countryOfBirth: v} as any)} />
                    <Field label="Marital Status (Tình trạng hôn nhân)" hint="Married, Widowed, Divorced..." value={data.fatherDetails?.maritalStatus ?? ''} onChange={v => update('fatherDetails', {...(data.fatherDetails||{}), maritalStatus: v} as any)} />
                </div>
             </div>
             <div className="bg-white p-4 border border-[#DCDDE1] rounded-lg">
                <h6 className="font-bold text-[12px] text-[#2F3640] mb-3">Thông tin Mẹ (Mother)</h6>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="col-span-1 lg:col-span-2">
                       <Field label="Full Name (Họ và Tên)" value={data.motherDetails?.fullName ?? ''} onChange={v => update('motherDetails', {...(data.motherDetails||{}), fullName: v, relationship: 'Mother'} as any)} />
                    </div>
                    <Field label="Date of Birth (Ngày sinh)" value={data.motherDetails?.dateOfBirth ?? ''} onChange={v => update('motherDetails', {...(data.motherDetails||{}), dateOfBirth: v} as any)} />
                    <Field label="Country of Birth (Quốc gia sinh)" value={data.motherDetails?.countryOfBirth ?? ''} onChange={v => update('motherDetails', {...(data.motherDetails||{}), countryOfBirth: v} as any)} />
                    <Field label="Marital Status (Tình trạng hôn nhân)" hint="Married, Widowed, Divorced..." value={data.motherDetails?.maritalStatus ?? ''} onChange={v => update('motherDetails', {...(data.motherDetails||{}), maritalStatus: v} as any)} />
                </div>
             </div>
          </div>

          <DynamicList 
            title="Siblings Details (Thông tin Anh Chị Em ruột)"
            description="Thêm thân nhân là anh/chị/em ruột thịt của bạn."
            addLabel="Thêm Anh/Chị/Em"
            items={data.siblingsDetails} 
            defaultItem={{relationship: '', fullName: '', dateOfBirth: '', countryOfBirth: '', maritalStatus: ''}} 
            onChange={v => update('siblingsDetails', v as any)} 
            renderRow={(item, act) => (
            <>
              <Field label="Relationship (Anh/Chị/Em)" hint="Brother / Sister" value={item.relationship} onChange={v => act({...item, relationship: v})} />
              <div className="col-span-1 lg:col-span-2">
                 <Field label="Full Name (Họ và Tên)" value={item.fullName} onChange={v => act({...item, fullName: v})} />
              </div>
              <Field label="Date of Birth (Ngày sinh)" value={item.dateOfBirth} onChange={v => act({...item, dateOfBirth: v})} />
              <Field label="Country of Birth (Quốc gia sinh)" value={item.countryOfBirth} onChange={v => act({...item, countryOfBirth: v})} />
              <Field label="Marital Status (Tình trạng hôn nhân)" value={item.maritalStatus} onChange={v => act({...item, maritalStatus: v})} />
            </>
          )} />

          <DynamicList 
            title="Children's Details (Con riêng / Con chung / Con nuôi)"
            description="Thêm thông tin của các con (kể cả con riêng hoặc con nuôi của bạn)."
            addLabel="Thêm con (Add Child)"
            items={data.childrenDetails || []} 
            defaultItem={{relationship: 'Child', fullName: '', dateOfBirth: '', countryOfBirth: '', maritalStatus: ''}} 
            onChange={v => update('childrenDetails', v as any)} 
            renderRow={(item, act) => (
            <>
              <div className="col-span-1 lg:col-span-2">
                 <Field label="Full Name (Họ và Tên)" value={item.fullName} onChange={v => act({...item, fullName: v})} />
              </div>
              <Field label="Date of Birth (Ngày sinh)" value={item.dateOfBirth} onChange={v => act({...item, dateOfBirth: v})} />
              <Field label="Country of Birth (Quốc gia sinh)" value={item.countryOfBirth} onChange={v => act({...item, countryOfBirth: v})} />
              <Field label="Marital Status (Tình trạng hôn nhân)" value={item.maritalStatus} onChange={v => act({...item, maritalStatus: v})} />
            </>
          )} />

          <DynamicList 
            title="Previous Relationships (Mối quan hệ trước đây)" 
            description="Kê khai vợ/chồng cũ (nếu có - bao gồm cả bảo lãnh người khác hoặc được người khác bảo lãnh)."
            addLabel="Thêm người cũ"
            items={data.previousRelationships} 
            defaultItem={{fullName: '', dateOfBirth: '', startDate: '', endDate: '', howAndWhyEnded: '', numberOfChildren: '', wasSponsoredOrSponsoring: '', sponsorshipType: '', sponsorshipLodgedLocation: '', sponsorshipLodgedDate: '', visaGrantDate: ''}} 
            onChange={v => update('previousRelationships', v as any)} 
            renderRow={(item, act) => (
            <>
              <div className="col-span-1 lg:col-span-2">
                 <Field label="Full Name (Tên người cũ)" value={item.fullName} onChange={v => act({...item, fullName: v})} />
              </div>
              <Field label="Date of Birth (Ngày sinh)" value={item.dateOfBirth} onChange={v => act({...item, dateOfBirth: v})} />
              <Field label="Start Date (Ngày bắt đầu mối quan hệ)" hint="Ngày chính thức yêu nhau/sống chung" value={item.startDate} onChange={v => act({...item, startDate: v})} />
              <Field label="End Date (Ngày kết thúc/Ly hôn)" hint="Ngày chính thức chia tay" value={item.endDate} onChange={v => act({...item, endDate: v})} />
              <Field label="Number of Children (Số con chung)" hint="Ghi số lượng con chung trong mối quan hệ này" value={item.numberOfChildren} onChange={v => act({...item, numberOfChildren: v})} />
              <div className="col-span-1 lg:col-span-3">
                <Field label="How & Why Ended (Lý do kết thúc)" hint="Ví dụ: Ly hôn, Không chung sống..." value={item.howAndWhyEnded} onChange={v => act({...item, howAndWhyEnded: v})} />
              </div>
              {type === 'sponsor' && (
                <>
                  <div className="col-span-1 lg:col-span-3">
                    <SelectField 
                      label="Từng có bảo lãnh visa vợ/chồng trong mqh này không?" 
                      hint="Did you sponsor them or were you sponsored by them?"
                      value={item.wasSponsoredOrSponsoring} 
                      onChange={v => act({...item, wasSponsoredOrSponsoring: v})}
                      options={[{label: 'Không (No)', value: 'No'}, {label: 'Có (Yes)', value: 'Yes'}]}
                    />
                  </div>
                  {item.wasSponsoredOrSponsoring === 'Yes' && (
                    <>
                      <SelectField 
                        label="Loại bảo lãnh (Sponsorship Type)" 
                        value={item.sponsorshipType} 
                        onChange={v => act({...item, sponsorshipType: v})}
                        options={[{label: 'Tôi bảo lãnh người đó (I sponsored them)', value: 'I sponsored them'}, {label: 'Người đó bảo lãnh tôi (They sponsored me)', value: 'They sponsored me'}]}
                      />
                      <SelectField 
                        label="Nơi nộp hồ sơ (Lodgement Location)" 
                        value={item.sponsorshipLodgedLocation} 
                        onChange={v => act({...item, sponsorshipLodgedLocation: v})}
                        options={[{label: 'Việt Nam (Vietnam)', value: 'Vietnam'}, {label: 'Úc (Australia)', value: 'Australia'}, {label: 'Khác (Other)', value: 'Other'}]}
                      />
                      <Field label="Sponsorship Lodged (Ngày nộp HS)" hint="Tháng/Năm" value={item.sponsorshipLodgedDate} onChange={v => act({...item, sponsorshipLodgedDate: v})} />
                      <Field label="Visa Grant Date (Ngày cấp visa)" hint="Tháng/Năm" value={item.visaGrantDate} onChange={v => act({...item, visaGrantDate: v})} />
                    </>
                  )}
                </>
              )}
            </>
          )} />
          
          <DynamicList 
            title="Travel History (Lịch sử các nước từng đi 10 năm qua)"
            description="Liệt kê mỗi quốc gia bạn từng đi đến (trừ quê hương) trong 10 năm qua."
            addLabel="Thêm chuyến đi nước ngoài"
            items={data.travelHistory} 
            defaultItem={{country: '', dateFrom: '', dateTo: '', reason: ''}} 
            onChange={v => update('travelHistory', v as any)} 
            renderRow={(item, act) => (
            <>
              <Field label="Country (Quốc gia)" value={item.country} onChange={v => act({...item, country: v})} />
              <Field label="Date From (Ngày đi)" value={item.dateFrom} onChange={v => act({...item, dateFrom: v})} />
              <Field label="Date To (Ngày về)" value={item.dateTo} onChange={v => act({...item, dateTo: v})} />
              <div className="col-span-1 lg:col-span-3">
                 <Field label="Reason (Lý do đến)" value={item.reason} onChange={v => act({...item, reason: v})} />
              </div>
            </>
          )} />

          {type !== 'sponsor' && (
            <DynamicList 
              title="Visa Refusals / Cancellations (Từ chối/Huỷ visa)"
              description="Khai báo nếu từng bị Úc hoặc nước nào khác từ chối visa."
              addLabel="Thêm lịch sử bị từ chối/huỷ Visa"
              items={data.visaRefusals} 
              defaultItem={{country: '', visaType: '', date: '', reason: ''}} 
              onChange={v => update('visaRefusals', v as any)} 
              renderRow={(item, act) => (
              <>
                <Field label="Country (Quốc gia)" value={item.country} onChange={v => act({...item, country: v})} />
                <Field label="Visa Type (Loại Visa)" value={item.visaType} hint="Ví dụ: Tourist Visa" onChange={v => act({...item, visaType: v})} />
                <Field label="Date of Refusal (Ngày bị từ chối)" value={item.date} onChange={v => act({...item, date: v})} />
                <div className="col-span-1 lg:col-span-3">
                   <Field label="Reason (Lý do)" hint="Nguyên nhân ghi trong thư từ chối" value={item.reason} onChange={v => act({...item, reason: v})} />
                </div>
              </>
            )} />
          )}
          
          <TextAreaField label="Criminal Offences (Tiền án, tiền sự...)" hint="Giải thích chi tiết nếu bạn từng dính líu pháp luật ở bất kì quốc gia nào." value={data.criminalOffences} onChange={v => update('criminalOffences', v)} />
          
          {type !== 'sponsor' && (
            <TextAreaField label="Health Issues (Vấn đề sức khỏe)" hint="Ví dụ: Bệnh truyền nhiễm, cần cấy ghép nội tạng..." value={data.healthIssues} onChange={v => update('healthIssues', v)} />
          )}
        </div>
      </div>
    </div>
  );
}

function RelationshipForm({ data, onChange }: { data: RelationshipInfo, onChange: (d: RelationshipInfo) => void }) {
  const update = (key: keyof RelationshipInfo, val: any) => onChange({ ...data, [key]: val });
  return (
    <div className="bg-[#FFFFFF] rounded-xl border border-[#DCDDE1] p-5 shadow-sm space-y-4 mb-6">
      <div className="font-bold text-[16px] text-[#2C3E50] border-b border-[#DCDDE1] pb-2 mb-3 tracking-wide">Relationship Details (Thông tin Mối Quan Hệ)</div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="First Met Date (Ngày lần đầu gặp nhau)" value={data.firstMetDate} onChange={v => update('firstMetDate', v)} />
        <Field label="First Met Location (Địa điểm lần đầu gặp)" value={data.firstMetLocation} onChange={v => update('firstMetLocation', v)} />
        <Field label="Engagement Date (Ngày đính hôn / Đám hỏi)" value={data.engagementDate} onChange={v => update('engagementDate', v)} />
        <Field label="Engagement Location (Nơi đính hôn)" value={data.engagementLocation} onChange={v => update('engagementLocation', v)} />
        <Field label="Marriage Registration Date (Ngày ký giấy kết hôn)" value={data.marriageRegistrationDate} onChange={v => update('marriageRegistrationDate', v)} />
        <Field label="Marriage Registration Location (Nơi ký giấy kết hôn)" value={data.marriageRegistrationLocation} onChange={v => update('marriageRegistrationLocation', v)} />
        <Field label="Wedding Celebration Date (Ngày tổ chức tiệc cưới)" value={data.weddingCelebrationDate} onChange={v => update('weddingCelebrationDate', v)} />
        <Field label="Wedding Location (Nơi tổ chức tiệc cưới)" value={data.weddingCelebrationLocation} onChange={v => update('weddingCelebrationLocation', v)} />
      </div>

      <div className="mt-8 border-t border-[#F2F4F4] pt-4">
        <DynamicList 
          title="Witnesses (Người làm chứng)"
          description="Người viết form 888 xác nhận mối quan hệ (Tên, ngày sinh, nghề nghiệp...)"
          addLabel="Thêm người làm chứng"
          items={data.witnesses} 
          defaultItem={{ fullName: '', dateOfBirth: '', relationship: '', occupation: '', yearsKnown: '', address: '', phone: '', email: '' }} 
          onChange={v => update('witnesses', v)} 
          renderRow={(item, act) => (
          <>
            <div className="col-span-1 md:col-span-2">
              <Field label="Full Name (Họ tên)" value={item.fullName} onChange={v => act({...item, fullName: v})} />
            </div>
            <Field label="Date of Birth (Ngày sinh)" value={item.dateOfBirth} onChange={v => act({...item, dateOfBirth: v})} />
            <Field label="Relationship (Quan hệ với bạn)" hint="Friend, Colleague, Relative..." value={item.relationship} onChange={v => act({...item, relationship: v})} />
            <Field label="Occupation (Nghề nghiệp)" value={item.occupation} onChange={v => act({...item, occupation: v})} />
            <Field label="Years Known (Quen biết bao lâu)" hint="Ví dụ: 5 years" value={item.yearsKnown} onChange={v => act({...item, yearsKnown: v})} />
            <div className="col-span-1 md:col-span-3">
              <Field label="Address (Địa chỉ)" value={item.address} onChange={v => act({...item, address: v})} />
            </div>
            <Field label="Phone (Điện thoại)" value={item.phone} onChange={v => act({...item, phone: v})} />
            <div className="col-span-1 md:col-span-2">
              <Field label="Email" value={item.email} onChange={v => act({...item, email: v})} />
            </div>
          </>
        )} />
      </div>
    </div>
  );
}

function ClientFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  const [appData, setAppData] = useState<ApplicationData>({
    applicant: { ...defaultPerson },
    sponsor: { ...defaultPerson },
    dependants: [],
    relationshipInfo: { ...defaultRelationship }
  });
  
  const [isSaving, setIsSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'applicant'|'sponsor'|'dependants'|'relationship'>('applicant');

  useEffect(() => {
    localforage.getItem<ApplicationData>(`case_${id}_appdata`).then((val) => {
      if (val) {
        setAppData(val);
      }
    });
  }, [id]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (btoa(encodeURIComponent(password)) === token || btoa(password) === token) {
        setIsAuthenticated(true);
        setError('');
      } else {
        setError('Mật mã không chính xác / Invalid password');
      }
    } catch (e) {
      setError('Mật mã không chính xác / Invalid password');
    }
  };

  const handleSubmit = async () => {
    setIsSaving(true);
    try {
      // 1. Lưu backup Offline (đề phòng rớt mạng)
      await localforage.setItem(`case_${id}_appdata`, appData);
      
      // 2. Gửi Data lên hệ thống Máy Chủ (Server)
      const res = await fetch(`/api/forms/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appData)
      });
      
      if (!res.ok) {
        throw new Error('Server Sync Error');
      }

      setIsSuccess(true);
      setTimeout(() => setIsSuccess(false), 4000);
    } catch (e) {
      alert('Đã xảy ra lỗi khi gửi dữ liệu lên máy chủ hệ thống. Bản ghi tạm đã được lưu Offline trên thiết bị.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportOffline = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `application_form_${id}_offline.json`);
    document.body.appendChild(downloadAnchorNode); 
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F4F7F6] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 text-center animate-in fade-in slide-in-from-bottom-4">
          <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6 text-rose-500">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Bảo mật thông tin</h1>
          <p className="text-slate-500 text-sm mb-8">Vui lòng nhập mật mã được cung cấp bởi luật sư/đại diện di trú để tiếp tục điền form.</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input 
                type="password" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Nhập mật mã / Enter password"
                className="w-full border-2 border-slate-200 rounded-xl p-4 text-center text-lg tracking-widest focus:outline-none focus:border-rose-300 focus:ring-4 focus:ring-rose-50 transition-all font-bold"
                autoFocus
              />
              {error && <p className="text-red-500 text-sm mt-3 font-semibold">{error}</p>}
            </div>
            <button 
              type="submit"
              className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-slate-200"
            >
              Tiếp tục <ChevronRight className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7F6] pb-24">
      <div className="bg-white border-b border-slate-200 pt-10 pb-16 px-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-50" />
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="flex items-center gap-2 text-rose-600 mb-3 text-xs font-black tracking-[0.2em] uppercase">
            <Shield className="w-4 h-4" /> 
            Thông tin bảo mật
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-800 mb-3 tracking-tight">Tờ Khai Thông Tin Cá Nhân</h1>
          <p className="text-slate-500 text-[15px] max-w-2xl leading-relaxed font-medium">
            Xin vui lòng điền đầy đủ và chính xác thông tin cá nhân. Thông tin này sẽ được bảo mật và tự động gửi trực tiếp đến hệ thống quản lý hồ sơ của Đại diện Di trú.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 -mt-8">
        <div className="bg-white rounded-t-2xl shadow-sm border border-[#DCDDE1] overflow-hidden">
          <div className="flex flex-wrap border-b border-slate-100">
            <button 
              className={cn("flex-1 px-4 py-4 md:py-6 text-sm md:text-[14px] font-black tracking-tight transition-all border-b-2 uppercase", activeTab==='applicant' ? "border-rose-500 text-rose-600 bg-rose-50/50" : "border-transparent text-slate-400 hover:text-slate-800 hover:bg-slate-50")}
              onClick={() => setActiveTab('applicant')}
            >
              1. Người được bảo lãnh
            </button>
            <button 
              className={cn("flex-1 px-4 py-4 md:py-6 text-sm md:text-[14px] font-black tracking-tight transition-all border-b-2 uppercase", activeTab==='sponsor' ? "border-rose-500 text-rose-600 bg-rose-50/50" : "border-transparent text-slate-400 hover:text-slate-800 hover:bg-slate-50")}
              onClick={() => setActiveTab('sponsor')}
            >
              2. Người bảo lãnh
            </button>
            <button 
              className={cn("flex-1 px-4 py-4 md:py-6 text-sm md:text-[14px] font-black tracking-tight transition-all border-b-2 uppercase", activeTab==='dependants' ? "border-rose-500 text-rose-600 bg-rose-50/50" : "border-transparent text-slate-400 hover:text-slate-800 hover:bg-slate-50")}
              onClick={() => setActiveTab('dependants')}
            >
              3. Người phụ thuộc
            </button>
            <button 
              className={cn("flex-1 px-4 py-4 md:py-6 text-sm md:text-[14px] font-black tracking-tight transition-all border-b-2 uppercase", activeTab==='relationship' ? "border-rose-500 text-rose-600 bg-rose-50/50" : "border-transparent text-slate-400 hover:text-slate-800 hover:bg-slate-50")}
              onClick={() => setActiveTab('relationship')}
            >
              4. Mối quan hệ
            </button>
          </div>

          <div className="p-4 md:p-8">
            {activeTab === 'applicant' && <PersonForm type="applicant" title="Applicant Profile (Người được bảo lãnh)" data={appData.applicant} onChange={d => setAppData({...appData, applicant: d})} />}
            {activeTab === 'sponsor' && <PersonForm type="sponsor" title="Sponsor Profile (Người bảo lãnh)" data={appData.sponsor} onChange={d => setAppData({...appData, sponsor: d})} />}
            {activeTab === 'relationship' && <RelationshipForm data={appData.relationshipInfo || defaultRelationship} onChange={d => setAppData({...appData, relationshipInfo: d})} />}
            {activeTab === 'dependants' && (
              <div className="space-y-6">
                {appData.dependants.length === 0 && (
                  <div className="text-center py-10 border-2 border-dashed border-[#DCDDE1] rounded-xl text-[#7F8C8D] bg-gray-50">
                    Chưa có người phụ thuộc nào. <br/> (No dependants added.)
                  </div>
                )}
                {appData.dependants.map((dep, index) => (
                  <div key={index} className="relative animate-in slide-in-from-top-4">
                    <button 
                      onClick={() => setAppData({...appData, dependants: appData.dependants.filter((_, i) => i !== index)})}
                      className="absolute top-2 right-2 text-[#E74C3C] bg-red-50 p-2 rounded-lg hover:bg-red-100 transition-colors z-10 font-bold text-[12px] flex items-center gap-1"
                    >
                      <Trash2 className="w-4 h-4" /> Xoá người này
                    </button>
                    <PersonForm type="dependant" title={`Dependant ${index + 1} (Người phụ thuộc ${index + 1})`} data={dep} onChange={d => {
                      const newDeps = [...appData.dependants];
                      newDeps[index] = d;
                      setAppData({...appData, dependants: newDeps});
                    }} />
                  </div>
                ))}
                <button 
                  onClick={() => setAppData({...appData, dependants: [...appData.dependants, {...defaultPerson}]})}
                  className="w-full border-2 border-dashed border-[#3498DB] rounded-xl p-5 text-[#3498DB] font-bold text-[14px] hover:bg-[#ebf5fb] transition-all flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" /> Thêm Người Phụ Thuộc (Add Dependant)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#DCDDE1] p-4 shadow-[0_-4px_10px_rgba(0,0,0,0.05)] z-20">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="text-[13px] text-[#7F8C8D] hidden md:block">
            Lưu ý: Bạn đang thực hiện quá trình tự lưu trữ Offline.
          </div>
          <div className="flex-1 md:flex-none flex items-center gap-3 w-full md:w-auto">
            {isSuccess && (
              <div className="flex-1 text-right text-[#27AE60] text-sm font-bold flex items-center justify-end gap-1.5 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" /> Đã lưu thành công!
              </div>
            )}
            <button 
              onClick={handleExportOffline}
              type="button"
              className="bg-[#2C3E50] text-[#ECF0F1] px-4 py-2.5 rounded-lg border border-[#34495E] hover:bg-[#1A252F] hover:text-[#FFFFFF] transition-colors font-bold text-[13px] flex items-center gap-2"
            >
              Tải File Offline (.json)
            </button>
            <button 
              onClick={handleSubmit}
              disabled={isSaving}
              className="w-full md:w-[200px] bg-[#2ECC71] text-white py-3 md:py-2.5 rounded-lg font-bold text-[15px] hover:bg-[#27AE60] transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isSaving ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="w-5 h-5" /> Lưu Hồ Sơ
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FormPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="h-screen flex items-center justify-center text-gray-500 font-bold bg-[#F4F7F6]">Loading...</div>}>
      <ClientFormPage params={params} />
    </Suspense>
  );
}

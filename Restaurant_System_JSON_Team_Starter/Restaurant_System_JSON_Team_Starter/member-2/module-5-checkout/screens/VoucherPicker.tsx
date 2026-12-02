"use client";
export default function VoucherPicker({code,onCodeChange}: {code:string;onCodeChange:(text:string)=>void}) {
 return <label>Restaurant voucher code (signed-in customers)<input className="field" maxLength={30} pattern="[A-Za-z0-9_\-]{2,30}" value={code} onChange={e=>onCodeChange(e.target.value)}/></label>;
}

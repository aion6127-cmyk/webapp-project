export default function Logo({ text='Run&Claim' }: { text?: string; }){
  return (
    <div style={{height:56,display:'flex',alignItems:'center',gap:12,padding:'0 16px'}}>
      <div style={{
        width:28,height:28,borderRadius:8,
        background:'linear-gradient(135deg,#1A73E8 0%,#5AB0FF 100%)'
      }}/>
      <div style={{fontWeight:700,letterSpacing:.2}}>{text}</div>
    </div>
  );
}

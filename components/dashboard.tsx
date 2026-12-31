"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, Menu, RefreshCw, X } from "lucide-react";
import type { Snapshot } from "@/lib/reporting";
import { channels, salesSeries, expectedAmazonPayouts, ingramRetailers, type Channel } from "@/lib/dashboard-metrics";
const money=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2});
function Metric({label,value,detail,accent=false}:{label:string;value:string;detail:string;accent?:boolean}) {
  return <article className={`metric-card ${accent?"accent":""}`}><p>{label}</p><strong>{value}</strong><span>{detail}</span></article>;
}
function Title({kicker,title,aside}:{kicker:string;title:string;aside?:React.ReactNode}) {
  return <div className="section-title"><div><p>{kicker}</p><h2>{title}</h2></div>{aside}</div>;
}
export default function Dashboard({snapshot}:{snapshot:Snapshot|null}) {
  const [menu,setMenu]=useState(false);
  const [series,setSeries]=useState<"copies"|"cumulative">("cumulative");
  const [overviewChannel,setOverviewChannel]=useState<Channel>("all");
  const [salesChannel,setSalesChannel]=useState<Channel>("all");
  const [payoutChannel,setPayoutChannel]=useState<Channel>("all");
  const router=useRouter();
  useEffect(()=>{const timer=setInterval(()=>router.refresh(),60000);return()=>clearInterval(timer);},[router]);
  function exportData(){
    if(!snapshot)return;
    const blob=new Blob([JSON.stringify(snapshot,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="from-scratch-sales.json";link.click();URL.revokeObjectURL(url);
  }
  const totals=snapshot?.totals;
  const payouts=snapshot?.payouts;
  const ingramCopies=snapshot?.ingramMonthly?.reduce((n,r)=>n+r.copies,0);
  const confirmed=(snapshot?.confirmations??[]).reduce((n,c)=>n+c.amount,0);
  const chart=salesSeries(snapshot,salesChannel);
  const latest=chart.at(-1);
  const expected=expectedAmazonPayouts(snapshot);
  const expectedTotal=expected.reduce((n,r)=>n+r.royalties,0);
  const amazonPayouts=payoutChannel!=="ingram";
  const payoutDataKnown=amazonPayouts && !!snapshot?.payments;
  const estimatedKnown=amazonPayouts && !!snapshot?.sales.length && !!snapshot?.payments;
  const ingramUnknown=payoutChannel!=="amazon";
  const retailers=ingramRetailers(snapshot);
  const allCopies=(totals?.copies??0)+(ingramCopies??0);
  const fmt=(v:number|undefined)=>v===undefined?"Not available":money.format(v);
  const nav=["Overview","Sales","Payouts"];
  function channelFilter(value:Channel,onChange:(value:Channel)=>void,label:string) {
    return <div className="segmented" role="group" aria-label={label}>{channels.map(c=><button key={c.value} aria-pressed={value===c.value} className={value===c.value?"selected":""} onClick={()=>onChange(c.value)}>{c.label}</button>)}</div>;
  }
  return <div className="app-shell">
    <aside className={menu?"sidebar open":"sidebar"}>
      <div className="sidebar-head"><div className="brand-mark">FS</div><button className="icon-button close" onClick={()=>setMenu(false)} aria-label="Close menu"><X/></button></div>
      <div className="book-label"><p>From Scratch</p><span>Sales intelligence</span></div>
      <nav>{nav.map((item,i)=><a href={`#${item.toLowerCase().replace(" ","-")}`} className={i===0?"active":""} key={item} onClick={()=>setMenu(false)}>{item}</a>)}</nav>
      <div className="sidebar-bottom"><div className="sync-note"><span/><p>{snapshot?"Live sales data":"Awaiting first sync"}</p><small>Last successfully imported export</small></div></div>
    </aside>
    <main>
      <header className="topbar"><button className="icon-button menu" onClick={()=>setMenu(true)} aria-label="Open menu"><Menu/></button><div><p>SALES DASHBOARD</p><h1>Good morning, Gabby + Ryan.</h1></div><div className="top-actions"><button className="range" onClick={()=>router.refresh()}><RefreshCw size={15}/> Refresh view</button><button className="export" onClick={exportData} disabled={!snapshot}><Download size={15}/> Export</button></div></header>
      <div className="content">
        <section id="overview" className="hero-section"><div className="hero-copy"><p className="eyebrow">Overview · all reported channels</p><h2>From Scratch</h2><p>{snapshot?`Reporting through ${snapshot.latestDate}. Synced ${new Date(snapshot.syncedAt).toLocaleString("en-US",{timeZone:"America/Los_Angeles"})} PT.`:"Your first successful import will appear here."}</p></div></section>
        <div className="chart-controls" style={{marginBottom:12}}>{channelFilter(overviewChannel,setOverviewChannel,"Overview platform")}</div>
        <section className="metric-grid">
          <Metric label="Reported copies sold" value={snapshot?(overviewChannel==="ingram"?ingramCopies?.toLocaleString("en-US")??"Not reported":overviewChannel==="amazon"?totals?.copies.toLocaleString("en-US")??"Not reported":allCopies.toLocaleString("en-US")):"Not available"} detail={overviewChannel==="all"?`Amazon ${totals?.copies??"not reported"} · IngramSpark ${ingramCopies??"not reported"}`:overviewChannel==="amazon"?"Amazon KDP":"IngramSpark distribution"} accent/>
          <Metric label="Reported gross sales" value={fmt(overviewChannel==="ingram"?undefined:totals?.gross)} detail={overviewChannel==="ingram"?"Gross sales not reported":"Retail sales estimate · USD equivalent"}/>
          <Metric label="Printing + platform fees" value={fmt(overviewChannel==="ingram"?undefined:totals?.fees)} detail={overviewChannel==="ingram"?"Costs not reported":"Retail estimate less royalties"}/>
          <Metric label="Reported net royalties" value={fmt(overviewChannel==="ingram"?undefined:totals?.royalties)} detail={overviewChannel==="ingram"?"Royalties not reported":"Earned proceeds · USD equivalent"} accent/>
          <Metric label="Gabby · 50%" value={fmt(overviewChannel==="ingram"||!totals?undefined:totals.royalties/2)} detail="50% of reported net royalties"/>
          <Metric label="Ryan · 50%" value={fmt(overviewChannel==="ingram"||!totals?undefined:totals.royalties/2)} detail="50% of reported net royalties"/>
        </section>
        {overviewChannel!=="amazon" && <p className="tax-note">{overviewChannel==="all"?"Financial totals cover all available dollar amounts; currently only Amazon provides them. ":""}IngramSpark has reported {ingramCopies===undefined?"no unit totals yet":`${ingramCopies} copies`}, but no gross sales, costs or royalties. Missing financial amounts are not treated as zero.</p>}
        {overviewChannel!=="ingram" && <p className="tax-note">Retail prices exclude reported sales tax. Royalties are already net of platform costs, which are not deducted twice. International amounts are converted to USD using dated reference rates. USD equivalents are estimates, not confirmed bank payouts.</p>}
        <section id="sales" className="panel sales-panel">
          <Title kicker="Sales velocity" title="Book sales by channel"/>
          <div className="chart-controls">{channelFilter(salesChannel,setSalesChannel,"Sales channel")}<div className="segmented" role="group" aria-label="Sales chart view"><button aria-pressed={series==="copies"} className={series==="copies"?"selected":""} onClick={()=>setSeries("copies")}>{salesChannel==="amazon"?"Daily":"Monthly"}</button><button aria-pressed={series==="cumulative"} className={series==="cumulative"?"selected":""} onClick={()=>setSeries("cumulative")}>Cumulative</button></div></div>
          <div className="chart-summary"><strong>{latest?.[series]??"—"}</strong><span>{series==="copies"?latest?`net copies in ${latest.period}`:"No reports": "net copies across all reported periods"}</span></div>
          {chart.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chart}><defs><linearGradient id="redFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c72d22" stopOpacity={.28}/><stop offset="100%" stopColor="#c72d22" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#ded8ca" strokeDasharray="2 4" vertical={false}/><XAxis dataKey="period" axisLine={false} tickLine={false} tick={{fill:"#776f64",fontSize:11}} minTickGap={35}/><YAxis allowDecimals={false} axisLine={false} tickLine={false} width={30} tick={{fontSize:11}}/><Tooltip formatter={(value)=>[value,"Net copies"]}/><Area type="monotone" dataKey={series} stroke="#b9251c" strokeWidth={2.5} fill="url(#redFill)" dot={chart.length===1}/></AreaChart></ResponsiveContainer></div> : <p className="payouts-note">No sales reports available for this channel yet.</p>}
          {salesChannel!=="amazon" && <p className="payouts-note">Monthly reporting preserves IngramSpark’s actual reporting periods; individual sale dates are unavailable.</p>}
          <div className="channel-breakdown" aria-label="Sales by distribution channel">
            <div className="channel-line"><span>Amazon</span><span>{totals?.copies??"—"} copies {allCopies>0&&totals?`· ${Math.round(totals.copies/allCopies*100)}%`:""}</span></div>
            <div className="channel-line"><span>IngramSpark</span><span>{ingramCopies??"Not reported"}{ingramCopies!==undefined?" copies":""} {allCopies>0&&ingramCopies!==undefined?`· ${Math.round(ingramCopies/allCopies*100)}%`:""}</span></div>
            {retailers.map(r=><div className="channel-line retailer-line" key={r.name}><span>↳ {r.name}</span><span>{r.copies} copies</span></div>)}
            {retailers.some(r=>r.name==="Retailer not reported")&&<p className="payouts-note">Retailers such as Barnes & Noble and bookstores appear separately when an export identifies them. Unattributed sales are not assigned to a store.</p>}
          </div>
        </section>
        <section className="panel payouts-panel" id="payouts">
          <Title kicker="Cash flow · separate from earned royalties" title="Payouts by platform"/>
          <div className="chart-controls">{channelFilter(payoutChannel,setPayoutChannel,"Payout platform")}</div>
          <div className="payouts-content">
            <p className="payouts-intro">Track money actually received, reported payments and royalties still awaiting payout.</p>
            <div className="payouts-grid">
              <Metric label="Confirmed money received" value={fmt(payoutDataKnown?confirmed:undefined)} detail={amazonPayouts?"Matched to the bank deposit ledger":"No IngramSpark payout records supplied"} accent/>
              <Metric label="Expected payouts · estimate" value={fmt(estimatedKnown?expectedTotal:undefined)} detail={amazonPayouts?"Earned royalties from sales periods with no matching paid report":"IngramSpark royalty amounts not reported"}/>
              <Metric label="Platform-reported payouts" value={fmt(payoutDataKnown?payouts?.totalUsd:undefined)} detail={amazonPayouts&&payouts?.count?`${payouts.count} paid payment records`:"No payment data for this platform"}/>
              <Metric label="Ryan · Zelle payments sent" value={fmt(payoutDataKnown?confirmed/2:undefined)} detail="Confirmed transfers, separate from estimated royalties"/>
            </div>
            {amazonPayouts && estimatedKnown && <div className="channel-breakdown"><h3>Expected Amazon payouts by sales month</h3>{expected.length?expected.map(r=><div key={r.month} className="channel-line"><span>{r.month} sales royalties</span><strong>{fmt(r.royalties)}</strong></div>):<p className="payouts-note">No unmatched sales royalties found in the imported reports.</p>}<p className="payouts-note">Amazon typically pays about 60 days after month end (90 days for Expanded Distribution), subject to payment requirements. Estimated amounts can change with fees, adjustments, exchange rates and payout thresholds.</p></div>}
            {ingramUnknown && <p className="payouts-note">IngramSpark payout and royalty amounts are not reported. {payoutChannel==="all"?"The displayed financial figures therefore cover Amazon only, not a complete cross-platform cash total.":"No zero-dollar payouts or expected amounts have been assumed."}</p>}
          </div>
        </section>
      </div><footer><div className="brand-mark small">FS</div><p>FROM SCRATCH · SALES REPORTING</p><span>Built for the story behind the numbers.</span></footer>
    </main>
  </div>;
}

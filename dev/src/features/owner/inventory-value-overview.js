/** Module: features/owner/inventory-value-overview. Adds available and sold listing values to the established Owner Inventory Tools overview. */
export function register(appContext){
  const renderOwnerAlerts=typeof appContext.ownerAlertsDashboardHTML==="function"
    ? appContext.ownerAlertsDashboardHTML.bind(appContext)
    : null;

  function availableInventoryValueSummary(){
    const cards=(Array.isArray(appContext.cards)?appContext.cards:[]).filter(card=>
      appContext.isLiveLifecycle(card) &&
      appContext.normalizeFilterValue(card.availability||"Available")==="available"
    );

    let valueMYR=0;
    let units=0;
    let missingPrice=0;

    cards.forEach(card=>{
      const rawQuantity=Number(card.quantity);
      const quantity=Number.isFinite(rawQuantity) && rawQuantity>0 ? rawQuantity : 1;
      units+=quantity;
      if(appContext.hasListedPrice(card.price_myr)){
        valueMYR+=Number(card.price_myr)*quantity;
      }else{
        missingPrice+=1;
      }
    });

    return {listings:cards.length,units,valueMYR,missingPrice};
  }

  function formatMYR(value){
    try{
      return new Intl.NumberFormat("en-MY",{
        style:"currency",
        currency:"MYR",
        maximumFractionDigits:0
      }).format(Number(value)||0);
    }catch{
      return `MYR ${Math.round(Number(value)||0).toLocaleString()}`;
    }
  }

  if(renderOwnerAlerts){
    appContext.ownerAlertsDashboardHTML=()=>{
      const html=renderOwnerAlerts();
      const summary=availableInventoryValueSummary();
      const note=[
        `${summary.listings} available listings`,
        `${summary.units.toLocaleString()} unit${summary.units===1?"":"s"}`,
        summary.missingPrice ? `${summary.missingPrice} without MYR price` : "MYR prices complete"
      ].join(" · ");
      const sold=appContext.cards.filter(card=>appContext.cardMatchesListingScope(card,"sold"));
      const priced=sold.filter(card=>appContext.hasListedPrice(card.price_myr));
      const soldValueMYR=priced.reduce((total,card)=>total+Number(card.price_myr),0);
      const missing=sold.length-priced.length;
      const soldNote=`${sold.length.toLocaleString()} sold listing${sold.length===1?"":"s"}${missing ? ` · ${missing.toLocaleString()} without MYR price` : ""}`;
      const valueTile=(href,label,value,detail)=>`
        <a href="${href}" class="owner-inventory-value-card">
          <strong>${value===null ? "—" : appContext.escapeHtml(formatMYR(value))}</strong>
          <span>${label}</span>
          <small>${appContext.escapeHtml(detail)}</small>
        </a>
      `;
      const overview=valueTile("#/inventory","Available inventory value",summary.valueMYR,note)
        +valueTile("#/sold","Total sold value",sold.length && !priced.length ? null : soldValueMYR,soldNote);
      const marker='<div class="owner-alerts-grid">';
      return html.includes(marker) ? html.replace(marker,`${marker}${overview}`) : html;
    };
  }

  appContext.availableInventoryValueSummary=availableInventoryValueSummary;
}

export function initialize(){
  // No initialization required.
}

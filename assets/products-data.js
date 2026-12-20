/*
  Products, plans, prices, images and categories all come from Novinzo (see assets/novinzo.js).
  Add or change them in the Novinzo dashboard; nothing needs editing here.

  Optional extras for things Novinzo has no field for, keyed by the product's Novinzo URL slug:
    'rust-external': {
      status: 'undetected',            // undetected | testing | maintenance | down | development | planned
      game: 'Rust',                    // defaults to the product's Novinzo category
      video: 'YouTube video id',
      screenshots: ['https://...'],
      tech: [{ icon: 'monitor', title: 'Supported Systems', text: 'Windows 10/11' }],
      features: [{ kicker: 'COMBAT', title: 'Aimbot', desc: '...', items: ['Aimbot', 'Smoothing'] }],
      plans: { '3 day': { note: 'Most Popular' }, 'Lifetime': { note: 'Best Value' } }   // by Novinzo variant name
    }
*/
window.SYNTHICAL_PRODUCT_EXTRAS = {};

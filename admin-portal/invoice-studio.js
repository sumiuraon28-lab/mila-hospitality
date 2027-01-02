(() => {
  "use strict";

  const STORAGE_KEYS = {
    BUSINESS: "mila_invoice_business_v1",
    INVOICES: "mila_invoice_records_v1",
    QUOTATIONS: "mila_quotation_records_v1",
    CLIENTS: "mila_invoice_clients_v1",
    SEQ: "mila_invoice_seq_v1",
    QUOTE_SEQ: "mila_quotation_seq_v1",
    ACTIVE_DRAFT: "mila_invoice_active_draft_v1",
    ACTIVE_QUOTE_DRAFT: "mila_quotation_active_draft_v1"
  };

  const DOC_TYPES = [
    { id: "TAX_INVOICE", label: "TAX INVOICE" },
    { id: "PROFORMA", label: "PROFORMA INVOICE" },
    { id: "QUOTATION", label: "SERVICE QUOTATION" },
    { id: "PROPOSAL_QUOTE", label: "PROPOSAL & QUOTATION" },
    { id: "PROPOSAL_ONLY", label: "PROPOSAL" },
    { id: "ESTIMATE", label: "COST ESTIMATE" },
    { id: "RECEIPT", label: "PAYMENT RECEIPT" }
  ];

  const INVOICE_DOC_TYPES = DOC_TYPES.filter((d) => ["TAX_INVOICE", "PROFORMA", "RECEIPT", "QUOTATION"].includes(d.id));
  const QUOTATION_DOC_TYPES = DOC_TYPES.filter((d) => ["QUOTATION", "PROPOSAL_QUOTE", "PROPOSAL_ONLY", "ESTIMATE", "PROFORMA"].includes(d.id));

  const STATUS_OPTIONS = [
    { id: "DRAFT", label: "Draft" },
    { id: "SENT", label: "Sent" },
    { id: "PARTIAL", label: "Partially Paid" },
    { id: "PAID", label: "Paid" },
    { id: "OVERDUE", label: "Overdue" }
  ];

  const QUOTATION_STATUS_OPTIONS = [
    { id: "DRAFT", label: "Draft" },
    { id: "SENT", label: "Sent to Client" },
    { id: "REVISED", label: "Revised" },
    { id: "APPROVED", label: "Approved" },
    { id: "DECLINED", label: "Declined" }
  ];

  const DEFAULT_QUOTATION_TERMS =
    "1. Payment Term: 50% advance upon confirmation of scope; balance payable as per agreed project milestones.\n" +
    "2. Validity: This quotation is valid for 15 days from the quotation date unless extended in writing.\n" +
    "3. Taxes & Travel: Applicable GST and out-of-station travel/accommodation (if any) will be billed as per actuals.";

  const DEFAULT_QUOTE_CLAUSES = [
    {
      title: "Payment Terms & Fee Schedule",
      body: "A 50% mobilization advance is payable upon confirmation of scope prior to project kickoff. Remaining milestone payments are payable within 7 days of invoice issuance. Applicable GST and statutory taxes shall be billed in addition to consultancy fees."
    },
    {
      title: "Scope of Work & Deliverables",
      body: "MILA Hospitality Consultant agrees to deliver the consultancy, pre-opening, culinary/mixology, training, or executive recruitment services strictly as detailed in the quotation above. Any additional deliverables outside the agreed scope shall be quoted and approved separately in writing."
    },
    {
      title: "Quotation Validity & Revisions",
      body: "This Proposal & Quotation is valid for 15 days from the quotation date unless extended in writing. Reasonable revisions within the original brief are included as mutually agreed."
    },
    {
      title: "Travel, Accommodation & Out-of-Pocket Expenses",
      body: "For out-of-station site visits, pre-opening audits, or on-site staff training, economy travel, comfortable hotel accommodation, local transfers, and meals for MILA consultants shall be arranged or reimbursed at actuals by the Client."
    },
    {
      title: "Client Cooperation & Confidentiality",
      body: "The Client shall provide timely approvals, site access, and required operational information to keep schedules on track. Both parties shall maintain strict confidentiality regarding proprietary recipes, SOP manuals, financials, and business data."
    },
    {
      title: "Cancellation, Refund & Governing Law",
      body: "Either party may terminate with 15 days' written notice. Mobilization advances and fees for completed milestones or work-in-progress are non-refundable once execution commences. Governed by the laws of India."
    }
  ];

  const QUOTE_CLAUSE_PRESETS = [
    {
      label: "+ Pre-Opening Consultancy",
      title: "Hospitality Pre-Opening Consultancy Terms",
      body: "MILA Hospitality Consultant shall govern the pre-opening critical path, OS&E/FF&E specification advisory, departmental SOP manuals, manning guides, and mock-stay/dry-run readiness as scheduled. Final civil handover, statutory licenses, vendor purchase orders, and capital approvals remain the Client's responsibility; site delays will proportionally adjust launch milestones."
    },
    {
      label: "+ Restaurant & Café Dev",
      title: "Restaurant & Café Development Terms",
      body: "MILA shall deliver concept positioning, commercial kitchen and espresso bar workflow schematics, standardized costed recipes, menu engineering, vendor recommendations, and soft-launch calibration. Equipment procurement, civil/MEP execution, FSSAI/municipal permits, and raw ingredient sourcing costs are borne directly by the Client."
    },
    {
      label: "+ Bar & Beverage Consultancy",
      title: "Bar & Beverage Consultancy Terms",
      body: "MILA's beverage program covers signature cocktail and zero-proof recipe creation, ergonomic speed-bar layout, pour-cost controls, prep-lab SOPs, and bar team certification. Excise/liquor licenses, bar fabrication, glassware, and tasting stock remain the Client's responsibility. Bespoke cocktail recipes and costing matrices are licensed exclusively to the contracted outlet upon full settlement."
    },
    {
      label: "+ Hospitality Training",
      title: "Hospitality Training & Academy Terms",
      body: "On-property and pre-opening training academies cover front-of-house etiquette, fine-dining service choreography, barista/bartender technical labs, and supervisory coaching per the approved workshop calendar. The Client shall ensure staff attendance, training space, and demonstration supplies; rescheduling requires at least 5 days' prior written notice."
    },
    {
      label: "+ Operations Management",
      title: "Operations Management & Turnaround Terms",
      body: "MILA shall conduct P&L diagnostics, mystery audits, inventory/vendor restructuring, shift roster optimization, and KPI governance reviews under the agreed turnaround roadmap. Financial improvements depend on timely implementation of MILA's operational recommendations and full transparency of POS, inventory, and accounting records by the Client."
    },
    {
      label: "+ Recruitment & Talent",
      title: "Recruitment & Talent Acquisition Terms",
      body: "MILA Talent conducts discreet executive search, practical culinary/mixology trials, and pre-opening brigade mobilization. Placement fees are payable as per agreed milestones upon candidate joining. If a placed candidate resigns or is terminated for performance reasons within 60 days of joining (provided full placement fees were settled on time), MILA will provide one complimentary replacement search for the same role."
    },
    {
      label: "+ Business & Concept Dev",
      title: "Business & Concept Development Terms",
      body: "MILA shall deliver catchment feasibility research, competitive positioning, original hospitality concept narratives, functional space briefs, and CAPEX/OPEX financial projections. Financial models represent good-faith industry estimates based on current market assumptions and do not constitute guaranteed revenue or profit projections."
    },
    {
      label: "+ Management Solutions",
      title: "Hospitality Management Solutions Terms",
      body: "Under interim executive leadership, owner-representative asset stewardship, or monthly/quarterly advisory retainers, MILA provides strategic oversight, SOP compliance, and performance reporting while day-to-day statutory liabilities, payroll, vendor contracts, and insurance remain strictly with the property owner. Retainer fees are payable monthly in advance with 30 days' written notice for termination."
    },
    {
      label: "+ Non-Solicitation",
      title: "Non-Solicitation of Consultants",
      body: "During the engagement and for 12 months thereafter, the Client agrees not to directly hire or engage MILA's consultants, trainers, or associates outside MILA Hospitality Consultant without prior written approval."
    }
  ];

  const COMPLETE_BAR_PREOPENING_TEMPLATE = {
    docType: "PROPOSAL_QUOTE",
    projectTitle: "COMPLETE BAR PRE-OPENING CONSULTANCY — From Concept to Grand Opening",
    notes:
      "PROPOSED SCOPE OF WORK\n" +
      "MILA Hospitality Consultant will provide comprehensive pre-opening consultancy services to plan, coordinate and establish the bar's operational requirements, ensuring the business is professionally prepared before its official launch.",
    items: [
      {
        title: "1. CONCEPT DEVELOPMENT & PROJECT PLANNING",
        description:
          "• Initial client meeting and requirement assessment.\n" +
          "• Site visit and operational feasibility assessment.\n" +
          "• Bar concept development and positioning.\n" +
          "• Target audience and competitor analysis.\n" +
          "• Seating capacity and operational planning.\n" +
          "• Project execution timeline.\n" +
          "• Preliminary investment and budget planning.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "2. LAYOUT & INFRASTRUCTURE COORDINATION",
        description:
          "• Bar counter and bartender workflow planning.\n" +
          "• Kitchen workflow and service station planning.\n" +
          "• Guest seating arrangement recommendations.\n" +
          "• Bar and kitchen equipment placement.\n" +
          "• Storage and liquor store planning.\n" +
          "• Electrical, plumbing and drainage requirements coordination.\n" +
          "• Lighting, ventilation and AC requirements coordination.\n" +
          "• Coordination with architects and interior contractors.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "3. BAR & KITCHEN SETUP",
        description:
          "• Bar equipment requirement list.\n" +
          "• Kitchen equipment requirement list.\n" +
          "• Small equipment and operational tools selection.\n" +
          "• Glassware, crockery and cutlery selection.\n" +
          "• Equipment specifications and BOQ preparation.\n" +
          "• Vendor quotations and comparison.\n" +
          "• Procurement coordination.\n" +
          "• Equipment installation and operational testing supervision.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "4. FOOD & BEVERAGE MENU DEVELOPMENT",
        description:
          "• Food menu planning and development.\n" +
          "• Cocktail and mocktail menu development.\n" +
          "• Beer, wine and spirits selection recommendations.\n" +
          "• Standardised recipes and preparation methods.\n" +
          "• Ingredient specifications and portion control.\n" +
          "• Food and beverage costing.\n" +
          "• Selling price recommendations.\n" +
          "• Menu engineering and profitability analysis.\n" +
          "• Menu design and printing coordination.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "5. MANPOWER PLANNING & RECRUITMENT",
        description:
          "• Department-wise manpower planning.\n" +
          "• Organisation structure preparation.\n" +
          "• Job descriptions and responsibilities.\n" +
          "• Salary structure recommendations.\n" +
          "• Recruitment and candidate shortlisting.\n" +
          "• Interview coordination.\n" +
          "• Staff selection and joining coordination.",
        sac: "998511",
        qty: 1,
        rate: 0
      },
      {
        title: "6. STAFF TRAINING & DEVELOPMENT",
        description:
          "• Grooming and personal hygiene standards.\n" +
          "• Guest handling and hospitality etiquette.\n" +
          "• Bar operations and cocktail preparation.\n" +
          "• Food service standards.\n" +
          "• Order-taking and POS training.\n" +
          "• Upselling and sales techniques.\n" +
          "• Complaint handling.\n" +
          "• Opening and closing procedures.\n" +
          "• Department-wise operational training.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "7. OPERATIONAL SOP & SYSTEM DEVELOPMENT",
        description:
          "• Bar opening and closing SOP.\n" +
          "• Kitchen opening and closing SOP.\n" +
          "• Service department SOP.\n" +
          "• Inventory and stock management.\n" +
          "• Liquor stock control and reconciliation.\n" +
          "• Food stock control and wastage management.\n" +
          "• Purchase and receiving procedures.\n" +
          "• Cash handling and billing procedures.\n" +
          "• Daily sales reporting formats.\n" +
          "• Staff attendance and duty roster formats.\n" +
          "• Cleaning and hygiene checklists.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "8. VENDOR SOURCING & PROCUREMENT COORDINATION",
        description:
          "• Food and beverage vendor identification.\n" +
          "• Authorised liquor supply channel coordination.\n" +
          "• Kitchen and bar consumables sourcing.\n" +
          "• Uniform sourcing.\n" +
          "• Glassware and crockery sourcing.\n" +
          "• Cleaning materials and operational supplies.\n" +
          "• Supplier quotation comparison.\n" +
          "• Opening stock requirement planning.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "9. LICENCE & COMPLIANCE COORDINATION",
        description:
          "• Applicable licence and statutory requirement checklist.\n" +
          "• Coordination with the owner's appointed legal and compliance professionals.\n" +
          "• Documentation assistance and follow-up.\n" +
          "• Licence status tracking.\n" +
          "• Operational compliance checklist.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "10. PRE-OPENING & LAUNCH MANAGEMENT",
        description:
          "• Equipment readiness inspection.\n" +
          "• Bar and kitchen trial runs.\n" +
          "• Food and beverage menu testing.\n" +
          "• Opening stock verification.\n" +
          "• POS and billing system testing.\n" +
          "• Staff mock service and simulation.\n" +
          "• Service workflow evaluation.\n" +
          "• Soft-opening supervision.\n" +
          "• Identification and correction of operational gaps.\n" +
          "• Grand-opening operational coordination.\n" +
          "• Final operational readiness and handover.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "11. POST-OPENING OPERATIONAL SUPPORT",
        description:
          "• Initial operational monitoring.\n" +
          "• Staff performance feedback.\n" +
          "• Inventory and wastage review.\n" +
          "• Food and beverage cost monitoring.\n" +
          "• Daily sales performance review.\n" +
          "• Guest experience feedback.\n" +
          "• Operational improvement recommendations.\n\n" +
          "Proposed post-opening support period: 30 days, subject to the agreed commercial package.",
        sac: "998311",
        qty: 1,
        rate: 0
      }
    ],
    termsClauses: [
      {
        title: "DELIVERABLES FROM MILA HOSPITALITY CONSULTANT",
        body:
          "1. Project planning and execution roadmap.\n" +
          "2. Equipment BOQ and procurement checklist.\n" +
          "3. Food and beverage menus with costing sheets.\n" +
          "4. Standardised recipe cards.\n" +
          "5. Department-wise manpower chart.\n" +
          "6. Recruitment and staffing coordination.\n" +
          "7. Staff training programme.\n" +
          "8. Operational SOP manual.\n" +
          "9. Inventory and stock management formats.\n" +
          "10. Vendor and supplier database.\n" +
          "11. Opening stock requirement list.\n" +
          "12. Pre-opening readiness checklist.\n" +
          "13. Soft-opening evaluation report.\n" +
          "14. Final operational handover report."
      },
      {
        title: "SERVICES & EXPENSES NOT INCLUDED IN CONSULTANCY FEES",
        body:
          "The following expenses and services will be borne directly by the client unless separately agreed in writing:\n" +
          "• Interior design and execution.\n" +
          "• Civil and construction work.\n" +
          "• Electrical, plumbing and installation expenses.\n" +
          "• Furniture, fixtures and equipment purchases.\n" +
          "• Food, beverage and liquor opening stock.\n" +
          "• Government licence and statutory fees.\n" +
          "• Legal, CA and third-party professional charges.\n" +
          "• Employee salaries, benefits and accommodation.\n" +
          "• POS software and subscription charges.\n" +
          "• Marketing, advertising and launch event expenses.\n" +
          "• Printing, branding and promotional materials.\n" +
          "• Travel and accommodation outside the agreed project location.\n" +
          "• Any additional services beyond the approved scope."
      },
      {
        title: "COMMERCIAL TERMS & CONDITIONS",
        body:
          "1. Consultancy fees will be finalised based on project size, seating capacity, operational requirements and agreed scope of work.\n" +
          "2. Work will commence upon written approval of the proposal and receipt of the agreed advance payment.\n" +
          "3. Payments will be made according to mutually agreed project milestones.\n" +
          "4. Any additional work outside the approved scope will be quoted separately.\n" +
          "5. Project timelines depend on site readiness, client approvals, contractor execution, procurement and statutory approvals.\n" +
          "6. The client will be responsible for all project investments, third-party payments and statutory obligations.\n" +
          "7. MILA will provide consultancy, planning, coordination and operational guidance as defined in the approved scope.\n" +
          "8. Any delay caused by third-party vendors, contractors or statutory authorities may affect the project timeline."
      },
      {
        title: "OUR COMMITMENT",
        body:
          "At MILA Hospitality Consultant, we believe a successful bar is built on more than attractive interiors. It requires the right concept, efficient systems, a well-trained team, controlled operations and a memorable guest experience.\n\n" +
          "Our objective is to transform your vision into a professionally planned and operationally ready hospitality business.\n\n" +
          "MILA HOSPITALITY CONSULTANT\n" +
          "YOUR VISION. OUR EXPERTISE. YOUR SUCCESS.\n" +
          "From Concept to Grand Opening — We Make It Happen."
      }
    ]
  };

  const RESTAURANT_CAFE_DEVELOPMENT_TEMPLATE = {
    docType: "PROPOSAL_QUOTE",
    projectTitle: "RESTAURANT & CAFÉ DEVELOPMENT CONSULTANCY — From Concept Development to Grand Opening",
    notes:
      "SCOPE OF WORK\n" +
      "MILA Hospitality Consultant will provide comprehensive restaurant and café development consultancy services, covering concept planning, infrastructure coordination, kitchen development, menu engineering, recruitment, staff training, operational systems and pre-opening management.",
    items: [
      {
        title: "1. CONCEPT DEVELOPMENT & BUSINESS PLANNING",
        description:
          "• Initial client meeting and business requirement assessment.\n" +
          "• Site visit and location assessment.\n" +
          "• Restaurant or café concept development.\n" +
          "• Cuisine and food category selection.\n" +
          "• Target customer identification.\n" +
          "• Competitor and market analysis.\n" +
          "• Brand positioning and dining experience planning.\n" +
          "• Seating capacity and operational planning.\n" +
          "• Preliminary investment and budget estimation.\n" +
          "• Project execution timeline.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "2. SPACE PLANNING & LAYOUT COORDINATION",
        description:
          "• Guest seating and table arrangement planning.\n" +
          "• Kitchen layout and workflow planning.\n" +
          "• Food preparation and cooking station planning.\n" +
          "• Dishwashing and stewarding area planning.\n" +
          "• Billing and cashier counter positioning.\n" +
          "• Storage and dry store planning.\n" +
          "• Cold storage and refrigeration requirements.\n" +
          "• Service station planning.\n" +
          "• Electrical, plumbing and drainage requirements coordination.\n" +
          "• Lighting, ventilation and exhaust requirements coordination.\n" +
          "• Washroom and staff facility planning.\n" +
          "• Coordination with architects and interior contractors.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "3. KITCHEN DEVELOPMENT & EQUIPMENT PLANNING",
        description:
          "• Kitchen equipment requirement assessment.\n" +
          "• Equipment BOQ (Bill of Quantities) preparation.\n" +
          "• Cooking range, oven, fryer and grill selection.\n" +
          "• Refrigerators, freezers and chillers planning.\n" +
          "• Preparation tables and workstations.\n" +
          "• Exhaust and ventilation requirements.\n" +
          "• Food preparation tools and small equipment.\n" +
          "• Storage racks and shelving.\n" +
          "• Crockery, cutlery and kitchen utensils.\n" +
          "• Equipment specifications and vendor comparisons.\n" +
          "• Procurement and installation coordination.\n" +
          "• Equipment testing and operational readiness.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "4. MENU DEVELOPMENT & ENGINEERING",
        description:
          "• Food concept and cuisine planning.\n" +
          "• Complete food menu development.\n" +
          "• Breakfast, lunch, dinner and speciality menus, as applicable.\n" +
          "• Café beverage menu development.\n" +
          "• Coffee, tea, mocktail and speciality drink selection.\n" +
          "• Signature dish development.\n" +
          "• Standardised recipes and preparation methods.\n" +
          "• Ingredient specifications.\n" +
          "• Portion control and yield calculations.\n" +
          "• Food costing and selling price recommendations.\n" +
          "• Menu engineering and profitability analysis.\n" +
          "• Menu design and printing coordination.\n" +
          "• Seasonal and promotional menu planning.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "5. COFFEE & BEVERAGE PROGRAM DEVELOPMENT",
        description:
          "• Coffee and beverage menu planning.\n" +
          "• Espresso-based beverage selection.\n" +
          "• Coffee machine and grinder specifications.\n" +
          "• Brewing equipment recommendations.\n" +
          "• Coffee bean and supplier sourcing.\n" +
          "• Standardised coffee recipes.\n" +
          "• Beverage costing and pricing.\n" +
          "• Barista recruitment and training.\n" +
          "• Beverage presentation and service standards.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "6. MANPOWER PLANNING & RECRUITMENT",
        description:
          "• Department-wise manpower planning.\n" +
          "• Organisation chart preparation.\n" +
          "• Job descriptions and responsibilities.\n" +
          "• Salary structure recommendations.\n" +
          "• Chef and kitchen team recruitment.\n" +
          "• Barista recruitment.\n" +
          "• Restaurant manager and supervisor recruitment.\n" +
          "• Captain, steward and service staff recruitment.\n" +
          "• Cashier and housekeeping recruitment.\n" +
          "• Candidate shortlisting and interview coordination.\n" +
          "• Joining and onboarding coordination.",
        sac: "998511",
        qty: 1,
        rate: 0
      },
      {
        title: "7. STAFF TRAINING & DEVELOPMENT",
        description:
          "• Personal grooming and hygiene standards.\n" +
          "• Food safety and handling practices.\n" +
          "• Kitchen operations and preparation standards.\n" +
          "• Food presentation and plating standards.\n" +
          "• Guest interaction and hospitality etiquette.\n" +
          "• Order-taking and table service.\n" +
          "• POS and billing procedures.\n" +
          "• Upselling and suggestive selling.\n" +
          "• Complaint handling.\n" +
          "• Table management and service sequence.\n" +
          "• Opening and closing procedures.\n" +
          "• Department-wise operational training.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "8. OPERATIONAL SOP & MANAGEMENT SYSTEMS",
        description:
          "• Kitchen opening and closing SOP.\n" +
          "• Restaurant service SOP.\n" +
          "• Food preparation and production SOP.\n" +
          "• Recipe standardisation and portion control.\n" +
          "• Inventory and stock management.\n" +
          "• Purchase and receiving procedures.\n" +
          "• Food wastage control.\n" +
          "• Food safety and hygiene checklists.\n" +
          "• Temperature monitoring records.\n" +
          "• Daily sales reporting formats.\n" +
          "• Cash handling and reconciliation.\n" +
          "• Staff attendance and duty roster.\n" +
          "• Cleaning and maintenance schedules.\n" +
          "• Customer complaint management.\n" +
          "• Vendor management procedures.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "9. VENDOR SOURCING & PROCUREMENT COORDINATION",
        description:
          "• Fresh vegetable and fruit suppliers.\n" +
          "• Meat, poultry and seafood suppliers.\n" +
          "• Dairy and bakery suppliers.\n" +
          "• Coffee and beverage suppliers.\n" +
          "• Grocery and dry goods suppliers.\n" +
          "• Kitchen equipment vendors.\n" +
          "• Crockery and cutlery suppliers.\n" +
          "• Packaging and takeaway material suppliers.\n" +
          "• Uniform and housekeeping suppliers.\n" +
          "• Vendor quotation comparison.\n" +
          "• Opening stock and procurement planning.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "10. BRANDING & CUSTOMER EXPERIENCE COORDINATION",
        description:
          "• Restaurant and café positioning recommendations.\n" +
          "• Menu presentation and design coordination.\n" +
          "• Staff uniform recommendations.\n" +
          "• Guest service standards.\n" +
          "• Table presentation and ambience recommendations.\n" +
          "• Packaging and takeaway presentation.\n" +
          "• Signage and customer-facing branding coordination.\n" +
          "• Customer feedback and review management process.\n" +
          "• Launch promotion planning in coordination with the client's marketing team.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "11. LICENCE & STATUTORY COMPLIANCE COORDINATION",
        description:
          "• Applicable FSSAI registration and licence requirements.\n" +
          "• Local trade licence requirements.\n" +
          "• GST registration and tax coordination with the owner's CA.\n" +
          "• Shops and Establishments requirements.\n" +
          "• Fire safety and applicable NOCs.\n" +
          "• Building usage and occupancy compliance.\n" +
          "• Music and signage permissions, where applicable.\n" +
          "• Documentation coordination with appointed professionals.\n" +
          "• Compliance tracker and follow-up.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "12. PRE-OPENING & LAUNCH MANAGEMENT",
        description:
          "• Kitchen equipment installation and testing.\n" +
          "• Recipe trials and food tasting sessions.\n" +
          "• Menu finalisation.\n" +
          "• Food costing and pricing verification.\n" +
          "• Opening stock procurement coordination.\n" +
          "• Staff recruitment and onboarding.\n" +
          "• Complete staff training.\n" +
          "• POS and billing system testing.\n" +
          "• Kitchen trial runs.\n" +
          "• Mock service and guest simulation.\n" +
          "• Service timing and workflow assessment.\n" +
          "• Soft-opening supervision.\n" +
          "• Operational corrections and improvements.\n" +
          "• Grand-opening operational coordination.\n" +
          "• Final operational readiness inspection.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "13. POST-OPENING OPERATIONAL SUPPORT",
        description:
          "• Initial operational monitoring.\n" +
          "• Kitchen and service team performance review.\n" +
          "• Food cost and wastage monitoring.\n" +
          "• Inventory and stock control review.\n" +
          "• Sales performance analysis.\n" +
          "• Menu performance evaluation.\n" +
          "• Guest feedback and complaint review.\n" +
          "• Staff performance monitoring.\n" +
          "• Operational improvement recommendations.\n" +
          "• Monthly performance reporting, if contracted.",
        sac: "998311",
        qty: 1,
        rate: 0
      }
    ],
    termsClauses: [
      {
        title: "PROJECT DELIVERABLES",
        body:
          "MILA Hospitality Consultant will provide the following documents and operational resources as per the approved scope:\n" +
          "1. Restaurant/Café concept and development plan.\n" +
          "2. Project execution roadmap.\n" +
          "3. Equipment BOQ and procurement checklist.\n" +
          "4. Kitchen workflow recommendations.\n" +
          "5. Food and beverage menus.\n" +
          "6. Standardised recipe cards.\n" +
          "7. Food costing and pricing sheets.\n" +
          "8. Manpower and organisation chart.\n" +
          "9. Recruitment coordination.\n" +
          "10. Staff training programme.\n" +
          "11. Operational SOP manual.\n" +
          "12. Inventory and stock management formats.\n" +
          "13. Vendor and supplier database.\n" +
          "14. Opening stock requirement list.\n" +
          "15. Pre-opening readiness checklist.\n" +
          "16. Soft-opening evaluation report.\n" +
          "17. Final operational handover report."
      },
      {
        title: "EXCLUSIONS & ADDITIONAL EXPENSES",
        body:
          "The following expenses and services will be borne directly by the client unless separately agreed in writing:\n" +
          "• Interior design and construction.\n" +
          "• Civil, electrical and plumbing execution.\n" +
          "• Kitchen equipment and furniture purchases.\n" +
          "• Crockery, cutlery and operational materials.\n" +
          "• Food and beverage opening stock.\n" +
          "• Government licence and registration fees.\n" +
          "• CA, legal and third-party professional fees.\n" +
          "• Staff salaries, benefits and accommodation.\n" +
          "• POS software and subscription charges.\n" +
          "• Branding, printing and advertising expenses.\n" +
          "• Launch event expenses.\n" +
          "• Travel and accommodation outside the agreed project location.\n" +
          "• Any additional services beyond the approved consultancy scope."
      },
      {
        title: "COMMERCIAL TERMS & CONDITIONS",
        body:
          "1. Consultancy fees will depend on project size, seating capacity, cuisine, operational complexity and agreed deliverables.\n" +
          "2. Work will commence upon written approval of the proposal and receipt of the agreed advance payment.\n" +
          "3. Payments will be made according to mutually agreed project milestones.\n" +
          "4. Additional work outside the approved scope will be quoted separately.\n" +
          "5. Project timelines depend on site readiness, client approvals, contractor execution, procurement and statutory approvals.\n" +
          "6. The client will be responsible for all project investments, statutory obligations and third-party payments.\n" +
          "7. MILA will provide consultancy, planning, coordination and operational guidance as defined in the approved scope.\n" +
          "8. Any delay caused by third-party vendors, contractors or statutory authorities may affect the project timeline.\n" +
          "9. The duration of post-opening support, number of site visits and training days will be as specified in the commercial agreement."
      },
      {
        title: "OUR COMMITMENT",
        body:
          "At MILA Hospitality Consultant, we believe a successful restaurant or café is built through the right concept, a well-designed kitchen, exceptional food, trained professionals, efficient systems and memorable guest experiences.\n\n" +
          "Our objective is to transform your hospitality vision into a professionally developed and operationally sustainable business.\n\n" +
          "MILA HOSPITALITY CONSULTANT\n" +
          "YOUR VISION. OUR EXPERTISE. YOUR SUCCESS.\n" +
          "From Concept to Grand Opening — We Make It Happen."
      }
    ]
  };

  const BAR_BEVERAGE_CONSULTANCY_TEMPLATE = {
    docType: "PROPOSAL_QUOTE",
    projectTitle: "BAR & BEVERAGE CONSULTANCY — Crafting Exceptional Beverage Experiences. Building Profitable Bar Operations.",
    notes:
      "SCOPE OF WORK\n" +
      "MILA Hospitality Consultant provides specialised bar and beverage consultancy services focused on beverage development, bar operations, menu engineering, equipment planning, staff development, cost control and operational efficiency.",
    items: [
      {
        title: "1. BAR CONCEPT & BEVERAGE STRATEGY",
        description:
          "• Understanding the client's business concept and requirements.\n" +
          "• Bar concept development and positioning.\n" +
          "• Beverage identity and style development.\n" +
          "• Target customer and competitor analysis.\n" +
          "• Beverage category selection.\n" +
          "• Cocktail bar, premium bar, casual bar, sports bar or restaurant bar planning.\n" +
          "• Beverage pricing strategy.\n" +
          "• Beverage sales and profitability planning.\n" +
          "• Signature beverage programme development.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "2. BAR LAYOUT & WORKFLOW PLANNING",
        description:
          "• Bar counter layout recommendations.\n" +
          "• Bartender workstation planning.\n" +
          "• Bar equipment placement.\n" +
          "• Speed rail and bottle storage planning.\n" +
          "• Ice station and preparation area planning.\n" +
          "• Glassware storage and washing station planning.\n" +
          "• Under-counter refrigeration requirements.\n" +
          "• Back-bar display and storage planning.\n" +
          "• Bar lighting and operational ambience recommendations.\n" +
          "• Electrical, plumbing and drainage requirement coordination.\n" +
          "• Bartender movement and service workflow optimisation.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "3. BAR EQUIPMENT & TOOL CONSULTANCY",
        description:
          "• Bar equipment requirement assessment.\n" +
          "• Ice machine and ice storage planning.\n" +
          "• Bottle coolers and under-counter refrigerators.\n" +
          "• Glasswasher and washing equipment.\n" +
          "• Blenders and juicers.\n" +
          "• Cocktail shakers, strainers and bar spoons.\n" +
          "• Jiggers, muddlers and measuring tools.\n" +
          "• Ice tools and garnish equipment.\n" +
          "• Glassware and bar accessories.\n" +
          "• Equipment specifications and BOQ preparation.\n" +
          "• Vendor identification and quotation comparison.\n" +
          "• Procurement and installation coordination.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "4. COCKTAIL MENU DEVELOPMENT & INNOVATION",
        description:
          "• Complete cocktail menu development.\n" +
          "• Signature cocktail creation.\n" +
          "• Classic cocktail selection.\n" +
          "• Contemporary and innovative cocktail development.\n" +
          "• Seasonal cocktail menus.\n" +
          "• House specials and signature beverage concepts.\n" +
          "• Alcohol-free cocktail and mocktail development.\n" +
          "• Presentation and garnish concepts.\n" +
          "• Standardised cocktail recipes.\n" +
          "• Ingredient specifications.\n" +
          "• Preparation methods and serving standards.\n" +
          "• Menu descriptions and naming.\n" +
          "• Menu design and printing coordination.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "5. BEVERAGE PROGRAM DEVELOPMENT",
        description:
          "• Whisky, vodka, gin, rum and tequila selection recommendations.\n" +
          "• Brandy, liqueur and aperitif selection.\n" +
          "• Beer menu planning.\n" +
          "• Wine menu selection and development.\n" +
          "• Sparkling wine and speciality beverage recommendations.\n" +
          "• Mocktail and non-alcoholic beverage programme.\n" +
          "• Fresh juice and speciality mixer development.\n" +
          "• Premium and house pour recommendations.\n" +
          "• Beverage supplier coordination through authorised channels.\n" +
          "• Product selection based on target customers and pricing strategy.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "6. BEVERAGE COSTING & MENU ENGINEERING",
        description:
          "• Standardised beverage recipe costing.\n" +
          "• Alcohol measurement and pouring standards.\n" +
          "• Ingredient and garnish costing.\n" +
          "• Mixer and consumable costing.\n" +
          "• Beverage selling price recommendations.\n" +
          "• Gross profit and beverage margin calculations.\n" +
          "• Menu profitability analysis.\n" +
          "• Product performance evaluation.\n" +
          "• High-selling and low-selling beverage analysis.\n" +
          "• Beverage pricing and promotional strategy.\n" +
          "• Portion control and wastage management.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "7. BAR MANPOWER & RECRUITMENT",
        description:
          "• Bar department manpower planning.\n" +
          "• Bar organisation structure.\n" +
          "• Bar Manager recruitment.\n" +
          "• Head Bartender recruitment.\n" +
          "• Bartender recruitment.\n" +
          "• Bar Back recruitment.\n" +
          "• Bar Captain and service staff coordination.\n" +
          "• Job descriptions and responsibilities.\n" +
          "• Salary structure recommendations.\n" +
          "• Candidate shortlisting and interview coordination.\n" +
          "• Joining and onboarding coordination.",
        sac: "998511",
        qty: 1,
        rate: 0
      },
      {
        title: "8. BARTENDER TRAINING & DEVELOPMENT",
        description:
          "• Bar fundamentals and beverage knowledge.\n" +
          "• Spirits and liqueur knowledge.\n" +
          "• Classic cocktail preparation.\n" +
          "• Signature cocktail preparation.\n" +
          "• Measuring and pouring techniques.\n" +
          "• Cocktail shaking and stirring techniques.\n" +
          "• Garnishing and presentation.\n" +
          "• Glassware knowledge.\n" +
          "• Ice handling and management.\n" +
          "• Beer service standards.\n" +
          "• Wine service basics.\n" +
          "• Mocktail preparation.\n" +
          "• Speed, accuracy and consistency.\n" +
          "• Guest interaction and upselling.\n" +
          "• Responsible alcohol service.\n" +
          "• Bar opening and closing procedures.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "9. BAR OPERATIONS & SOP DEVELOPMENT",
        description:
          "• Bar opening and closing SOP.\n" +
          "• Standard cocktail preparation procedures.\n" +
          "• Beverage serving standards.\n" +
          "• Bottle handling and storage.\n" +
          "• Liquor inventory management.\n" +
          "• Daily opening and closing stock.\n" +
          "• Stock requisition and issue procedures.\n" +
          "• Beverage receiving procedures.\n" +
          "• Bottle reconciliation.\n" +
          "• Breakage and wastage control.\n" +
          "• Spill and complimentary drink records.\n" +
          "• Cash and billing procedures.\n" +
          "• Bar cleaning and hygiene standards.\n" +
          "• Staff duty allocation.\n" +
          "• Daily beverage sales reporting.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "10. INVENTORY & COST CONTROL SYSTEMS",
        description:
          "• Opening stock planning.\n" +
          "• Minimum and maximum stock levels.\n" +
          "• Par stock establishment.\n" +
          "• Daily consumption tracking.\n" +
          "• Physical stock verification.\n" +
          "• Liquor variance analysis.\n" +
          "• Beverage cost percentage monitoring.\n" +
          "• Stock movement and reconciliation.\n" +
          "• Slow-moving stock identification.\n" +
          "• Purchase planning and reorder levels.\n" +
          "• Inventory reporting formats.\n" +
          "• Internal stock control procedures.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "11. VENDOR SOURCING & PROCUREMENT",
        description:
          "• Authorised liquor supplier coordination.\n" +
          "• Beverage distributor identification.\n" +
          "• Fresh fruit and garnish suppliers.\n" +
          "• Syrup, puree and mixer suppliers.\n" +
          "• Coffee and non-alcoholic beverage suppliers.\n" +
          "• Glassware and bar accessories suppliers.\n" +
          "• Bar equipment vendors.\n" +
          "• Supplier quotation comparison.\n" +
          "• Purchase recommendations.\n" +
          "• Opening stock requirement planning.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "12. BEVERAGE BRANDING & GUEST EXPERIENCE",
        description:
          "• Signature beverage identity development.\n" +
          "• Cocktail presentation concepts.\n" +
          "• Beverage menu presentation.\n" +
          "• Garnish and glassware styling.\n" +
          "• Guest engagement recommendations.\n" +
          "• Beverage upselling techniques.\n" +
          "• Happy-hour and promotional beverage concepts.\n" +
          "• Seasonal beverage campaigns.\n" +
          "• Bar service standards.\n" +
          "• Customer feedback and experience improvement.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "13. PRE-OPENING BAR SETUP & LAUNCH",
        description:
          "• Bar station readiness inspection.\n" +
          "• Equipment installation and testing.\n" +
          "• Final beverage menu trials.\n" +
          "• Cocktail recipe standardisation.\n" +
          "• Opening stock verification.\n" +
          "• Bartender recruitment and training.\n" +
          "• Bar SOP implementation.\n" +
          "• POS beverage menu configuration coordination.\n" +
          "• Mock service and trial operations.\n" +
          "• Soft-opening supervision.\n" +
          "• Operational corrections.\n" +
          "• Grand-opening bar supervision.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "14. EXISTING BAR AUDIT & OPERATIONAL IMPROVEMENT",
        description:
          "• Existing bar operations assessment.\n" +
          "• Beverage menu evaluation.\n" +
          "• Cocktail quality and consistency audit.\n" +
          "• Bar workflow assessment.\n" +
          "• Bartender performance evaluation.\n" +
          "• Inventory and stock audit.\n" +
          "• Beverage cost analysis.\n" +
          "• Pouring and wastage control.\n" +
          "• Equipment and workstation assessment.\n" +
          "• Menu profitability review.\n" +
          "• Service quality evaluation.\n" +
          "• Operational improvement recommendations.\n" +
          "• Staff retraining where required.",
        sac: "998311",
        qty: 1,
        rate: 0
      }
    ],
    termsClauses: [
      {
        title: "PROJECT DELIVERABLES",
        body:
          "MILA Hospitality Consultant will provide the following as per the approved scope:\n" +
          "1. Bar concept and beverage strategy.\n" +
          "2. Bar layout and workflow recommendations.\n" +
          "3. Bar equipment BOQ.\n" +
          "4. Complete beverage menu.\n" +
          "5. Signature cocktail and mocktail recipes.\n" +
          "6. Standardised beverage recipe cards.\n" +
          "7. Beverage costing sheets.\n" +
          "8. Beverage pricing and profitability analysis.\n" +
          "9. Bar manpower structure.\n" +
          "10. Recruitment coordination.\n" +
          "11. Bartender training programme.\n" +
          "12. Bar operational SOP manual.\n" +
          "13. Liquor inventory and reconciliation formats.\n" +
          "14. Vendor and supplier database.\n" +
          "15. Opening stock requirement list.\n" +
          "16. Bar readiness checklist.\n" +
          "17. Operational audit and improvement report, where applicable."
      },
      {
        title: "EXCLUSIONS & ADDITIONAL EXPENSES",
        body:
          "The following expenses will be borne directly by the client unless separately agreed:\n" +
          "• Bar construction and interior execution.\n" +
          "• Bar equipment and machinery purchases.\n" +
          "• Glassware and bar accessories purchases.\n" +
          "• Alcohol, beverage and consumable stock.\n" +
          "• Government licence and statutory fees.\n" +
          "• Legal and professional charges.\n" +
          "• Staff salaries and benefits.\n" +
          "• POS software and subscription fees.\n" +
          "• Menu printing and branding expenses.\n" +
          "• Marketing and promotional expenses.\n" +
          "• Travel and accommodation outside the agreed location.\n" +
          "• Any additional services beyond the approved scope."
      },
      {
        title: "COMMERCIAL TERMS & CONDITIONS",
        body:
          "1. Consultancy fees will depend on the project size, beverage programme, number of outlets and agreed scope of work.\n" +
          "2. Work will commence upon written approval and receipt of the agreed advance payment.\n" +
          "3. Payments will follow mutually agreed project milestones.\n" +
          "4. Additional services outside the approved scope will be quoted separately.\n" +
          "5. Project timelines depend on client approvals, procurement and site readiness.\n" +
          "6. The client will be responsible for all purchases, statutory obligations and third-party payments.\n" +
          "7. The number of site visits, training sessions and support duration will be specified in the commercial agreement."
      },
      {
        title: "OUR COMMITMENT",
        body:
          "At MILA Hospitality Consultant, we believe a successful bar is built through creativity, technical knowledge, consistency and disciplined operations.\n\n" +
          "From signature cocktail creation to inventory control and bartender development, our objective is to build beverage programmes that deliver exceptional guest experiences while maintaining operational efficiency and profitability.\n\n" +
          "MILA HOSPITALITY CONSULTANT\n" +
          "YOUR VISION. OUR EXPERTISE. YOUR SUCCESS.\n" +
          "From Concept to Grand Opening — We Make It Happen."
      }
    ]
  };

  const HOSPITALITY_TRAINING_TEMPLATE = {
    docType: "PROPOSAL_QUOTE",
    projectTitle: "HOSPITALITY TRAINING & STAFF DEVELOPMENT — Developing People. Elevating Hospitality Standards.",
    notes:
      "SCOPE OF WORK\n" +
      "MILA Hospitality Consultant provides professional hospitality training and staff development programmes designed to improve employee performance, operational standards, service quality and guest experiences.",
    items: [
      {
        title: "1. HOSPITALITY FUNDAMENTALS & PROFESSIONALISM",
        description:
          "• Introduction to the hospitality industry.\n" +
          "• Understanding professional hospitality standards.\n" +
          "• Workplace discipline and professional conduct.\n" +
          "• Positive attitude and teamwork.\n" +
          "• Communication skills and professional behaviour.\n" +
          "• Time management and punctuality.\n" +
          "• Departmental coordination.\n" +
          "• Understanding guest expectations.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "2. PERSONAL GROOMING & HYGIENE",
        description:
          "• Personal grooming standards.\n" +
          "• Uniform and dress code guidelines.\n" +
          "• Personal hygiene and cleanliness.\n" +
          "• Hair, nails and personal presentation.\n" +
          "• Handwashing and sanitisation procedures.\n" +
          "• Food handler hygiene.\n" +
          "• Workplace cleanliness.\n" +
          "• Professional body language.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "3. GUEST HANDLING & CUSTOMER SERVICE",
        description:
          "• Guest greeting and welcoming standards.\n" +
          "• Guest interaction and communication.\n" +
          "• Understanding customer requirements.\n" +
          "• Handling guest requests.\n" +
          "• Professional telephone etiquette.\n" +
          "• Complaint handling and service recovery.\n" +
          "• Managing difficult situations.\n" +
          "• Creating memorable guest experiences.\n" +
          "• Guest feedback management.\n" +
          "• Building customer loyalty.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "4. RESTAURANT & FOOD SERVICE TRAINING",
        description:
          "• Restaurant service fundamentals.\n" +
          "• Table setup and mise-en-place.\n" +
          "• Menu knowledge and food descriptions.\n" +
          "• Order-taking procedures.\n" +
          "• KOT and POS operations.\n" +
          "• Food running and table service.\n" +
          "• Sequence of service.\n" +
          "• Table clearing and resetting.\n" +
          "• Upselling and suggestive selling.\n" +
          "• Buffet and banquet service, where applicable.\n" +
          "• Handling special guest requests.\n" +
          "• Coordination between kitchen and service teams.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "5. BAR & BEVERAGE TRAINING",
        description:
          "• Introduction to bar operations.\n" +
          "• Spirits and beverage knowledge.\n" +
          "• Whisky, vodka, gin, rum and tequila fundamentals.\n" +
          "• Classic cocktail knowledge.\n" +
          "• Cocktail preparation techniques.\n" +
          "• Measuring and pouring standards.\n" +
          "• Shaking, stirring and garnishing techniques.\n" +
          "• Glassware knowledge.\n" +
          "• Beer and wine service basics.\n" +
          "• Mocktail and non-alcoholic beverage preparation.\n" +
          "• Bar setup and mise-en-place.\n" +
          "• Beverage presentation and service.\n" +
          "• Inventory and stock control.\n" +
          "• Responsible alcohol service.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "6. BARISTA & CAFÉ TRAINING",
        description:
          "• Coffee fundamentals and bean knowledge.\n" +
          "• Espresso machine operations.\n" +
          "• Coffee grinder calibration.\n" +
          "• Espresso extraction.\n" +
          "• Milk steaming and texturing.\n" +
          "• Latte art fundamentals.\n" +
          "• Preparation of hot and cold coffee beverages.\n" +
          "• Coffee recipe standardisation.\n" +
          "• Beverage presentation.\n" +
          "• Coffee machine cleaning and maintenance.\n" +
          "• Café service standards.\n" +
          "• Customer interaction and upselling.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "7. KITCHEN OPERATIONS & CHEF DEVELOPMENT",
        description:
          "• Kitchen organisation and discipline.\n" +
          "• Kitchen hierarchy and responsibilities.\n" +
          "• Food preparation techniques.\n" +
          "• Mise-en-place planning.\n" +
          "• Recipe standardisation.\n" +
          "• Portion control.\n" +
          "• Food presentation and plating.\n" +
          "• Food storage and preservation.\n" +
          "• Food safety and hygiene.\n" +
          "• Cross-contamination prevention.\n" +
          "• Temperature control.\n" +
          "• Kitchen equipment handling.\n" +
          "• Food wastage management.\n" +
          "• Kitchen and service coordination.\n" +
          "• Cleaning and closing procedures.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "8. SUPERVISORY & MANAGEMENT TRAINING",
        description:
          "• Leadership and team management.\n" +
          "• Staff scheduling and duty allocation.\n" +
          "• Shift management.\n" +
          "• Performance monitoring.\n" +
          "• Conflict resolution.\n" +
          "• Staff motivation and development.\n" +
          "• Operational supervision.\n" +
          "• Daily briefing and debriefing.\n" +
          "• Sales monitoring.\n" +
          "• Cost control awareness.\n" +
          "• Guest complaint escalation.\n" +
          "• Reporting and communication with management.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "9. SALES, UPSELLING & REVENUE ENHANCEMENT",
        description:
          "• Suggestive selling techniques.\n" +
          "• Menu knowledge and product recommendations.\n" +
          "• Beverage upselling.\n" +
          "• Increasing average guest spending.\n" +
          "• Promoting signature products.\n" +
          "• Understanding customer preferences.\n" +
          "• Improving table turnover.\n" +
          "• Cross-selling food and beverages.\n" +
          "• Customer retention techniques.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "10. FOOD SAFETY & OPERATIONAL HYGIENE",
        description:
          "• Food safety fundamentals.\n" +
          "• Safe food handling practices.\n" +
          "• Personal hygiene standards.\n" +
          "• Food storage and labelling.\n" +
          "• Temperature monitoring.\n" +
          "• FIFO and FEFO stock rotation.\n" +
          "• Cross-contamination prevention.\n" +
          "• Cleaning and sanitisation schedules.\n" +
          "• Pest control awareness.\n" +
          "• Waste segregation and disposal.\n" +
          "• Hygiene inspection checklists.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "11. STANDARD OPERATING PROCEDURES & WORKPLACE DISCIPLINE",
        description:
          "• Department-wise SOP understanding.\n" +
          "• Opening and closing procedures.\n" +
          "• Daily operational checklists.\n" +
          "• Equipment handling procedures.\n" +
          "• Inventory and stock handling.\n" +
          "• Attendance and punctuality.\n" +
          "• Reporting procedures.\n" +
          "• Workplace safety.\n" +
          "• Emergency response awareness.\n" +
          "• Team communication and coordination.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "12. PRACTICAL ON-THE-JOB TRAINING",
        description:
          "• Live service demonstrations.\n" +
          "• Role-playing and guest interaction exercises.\n" +
          "• Practical restaurant service sessions.\n" +
          "• Bar and beverage preparation practice.\n" +
          "• Kitchen workflow demonstrations.\n" +
          "• Mock service and simulated operations.\n" +
          "• Performance observation.\n" +
          "• Individual feedback and correction.\n" +
          "• Department-wise practical assessments.",
        sac: "999293",
        qty: 1,
        rate: 0
      },
      {
        title: "13. TRAINING EVALUATION & PERFORMANCE ASSESSMENT",
        description:
          "• Initial staff skill assessment.\n" +
          "• Department-wise training evaluation.\n" +
          "• Practical skill assessment.\n" +
          "• Grooming and discipline evaluation.\n" +
          "• Guest handling assessment.\n" +
          "• Identification of training gaps.\n" +
          "• Individual performance feedback.\n" +
          "• Final training evaluation.\n" +
          "• Recommendations for further improvement.",
        sac: "999293",
        qty: 1,
        rate: 0
      }
    ],
    termsClauses: [
      {
        title: "TRAINING PROGRAMME DELIVERABLES",
        body:
          "MILA Hospitality Consultant will provide, as per the approved training programme:\n" +
          "1. Training requirement assessment.\n" +
          "2. Department-wise training plan.\n" +
          "3. Training schedule and session planning.\n" +
          "4. Training materials and learning resources.\n" +
          "5. Practical demonstration sessions.\n" +
          "6. Staff grooming and service standards.\n" +
          "7. Department-wise skill assessment.\n" +
          "8. Training attendance records.\n" +
          "9. Staff performance evaluation.\n" +
          "10. Training completion report.\n" +
          "11. Improvement recommendations.\n" +
          "12. Training completion certificates, where agreed."
      },
      {
        title: "TRAINING FORMATS",
        body:
          "• Basic Hospitality Training: For new employees entering the hospitality industry.\n" +
          "• Department-Specific Training: For chefs, bartenders, baristas, stewards, captains and housekeeping teams.\n" +
          "• Advanced Skill Development: For experienced hospitality professionals.\n" +
          "• Supervisory & Management Training: For managers, supervisors and team leaders.\n" +
          "• Corporate Hospitality Training: Customised programmes for hotels, restaurants, cafés, bars and hospitality groups.\n" +
          "• Pre-Opening Staff Training: Complete team preparation before a new hospitality establishment opens."
      },
      {
        title: "EXCLUSIONS & ADDITIONAL EXPENSES",
        body:
          "The following will be charged separately unless included in the agreed proposal:\n" +
          "• Training venue and accommodation.\n" +
          "• Food and refreshments during training.\n" +
          "• Travel and transportation outside the agreed location.\n" +
          "• External trainers and specialist instructors.\n" +
          "• Training equipment and consumables.\n" +
          "• Practical food and beverage ingredients.\n" +
          "• Printing of training manuals and materials.\n" +
          "• Extended training sessions beyond the agreed schedule.\n" +
          "• Additional training or refresher programmes."
      },
      {
        title: "COMMERCIAL TERMS & CONDITIONS",
        body:
          "1. Training fees will depend on the number of employees, departments, training days and programme complexity.\n" +
          "2. Training will commence upon written approval and receipt of the agreed advance payment.\n" +
          "3. The client must ensure staff availability during scheduled training sessions.\n" +
          "4. The training schedule will be mutually agreed upon.\n" +
          "5. Additional sessions beyond the approved scope will be charged separately.\n" +
          "6. Staff attendance and performance will be evaluated during the programme.\n" +
          "7. Training completion does not guarantee employee retention or future job performance."
      },
      {
        title: "OUR COMMITMENT",
        body:
          "At MILA Hospitality Consultant, we believe exceptional hospitality begins with exceptional people.\n\n" +
          "Our training programmes focus on developing professional, confident and skilled hospitality teams who understand service excellence, operational discipline and the importance of creating memorable guest experiences.\n\n" +
          "We don't just train employees; we develop hospitality professionals.\n\n" +
          "MILA HOSPITALITY CONSULTANT\n" +
          "YOUR VISION. OUR EXPERTISE. YOUR SUCCESS.\n" +
          "Building Skills. Creating Experiences. Elevating Hospitality."
      }
    ]
  };

  const OPERATIONS_MANAGEMENT_TEMPLATE = {
    docType: "PROPOSAL_QUOTE",
    projectTitle: "HOSPITALITY OPERATIONS MANAGEMENT",
    notes:
      "SCOPE OF SERVICES\n" +
      "MILA Hospitality Consultant will provide professional operational management support to establish, streamline and improve the overall functioning of the hospitality business.",
    items: [
      {
        title: "1. Daily Operations Management",
        description:
          "• Establishing daily operational procedures and routines.\n" +
          "• Monitoring opening and closing operations.\n" +
          "• Supervising front-of-house and back-of-house activities.\n" +
          "• Ensuring smooth coordination between all departments.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "2. Staff Management & Supervision",
        description:
          "• Staff duty allocation and shift scheduling.\n" +
          "• Monitoring staff attendance, grooming and discipline.\n" +
          "• Defining roles and responsibilities.\n" +
          "• Performance monitoring and staff coordination.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "3. Service Quality Management",
        description:
          "• Monitoring guest service standards.\n" +
          "• Improving table service and order-taking procedures.\n" +
          "• Handling guest complaints and feedback.\n" +
          "• Maintaining consistent hospitality standards.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "4. Kitchen & Bar Operations",
        description:
          "• Monitoring kitchen and bar workflows.\n" +
          "• Coordination between kitchen, bar and service teams.\n" +
          "• Maintaining food and beverage preparation standards.\n" +
          "• Monitoring portion control and product consistency.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "5. Inventory & Cost Control",
        description:
          "• Monitoring stock levels and consumption.\n" +
          "• Establishing inventory and store management systems.\n" +
          "• Monitoring food and beverage costs.\n" +
          "• Reducing wastage, pilferage and unnecessary expenses.\n" +
          "• Implementing daily stock and consumption reports.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "6. SOP Development & Implementation",
        description:
          "• Developing operational Standard Operating Procedures.\n" +
          "• Implementing checklists for all departments.\n" +
          "• Establishing hygiene, sanitation and safety standards.\n" +
          "• Creating reporting and accountability systems.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "7. Revenue & Business Performance",
        description:
          "• Monitoring daily sales and operational performance.\n" +
          "• Analysing menu performance and product movement.\n" +
          "• Identifying operational inefficiencies.\n" +
          "• Recommending strategies to improve profitability.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "8. Vendor & Purchase Coordination",
        description:
          "• Supplier coordination and purchase planning.\n" +
          "• Monitoring purchase requirements and delivery standards.\n" +
          "• Maintaining vendor performance records.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "9. Guest Experience & Brand Standards",
        description:
          "• Maintaining brand service standards.\n" +
          "• Improving customer experience and retention.\n" +
          "• Monitoring guest reviews and feedback.\n" +
          "• Implementing service improvement strategies.",
        sac: "998311",
        qty: 1,
        rate: 0
      },
      {
        title: "10. Operational Audits & Reporting",
        description:
          "• Conducting periodic operational inspections.\n" +
          "• Reviewing departmental performance.\n" +
          "• Identifying gaps and recommending corrective actions.\n" +
          "• Providing management reports and improvement plans.",
        sac: "998311",
        qty: 1,
        rate: 0
      }
    ],
    termsClauses: [
      {
        title: "OBJECTIVE",
        body:
          "To create a professionally managed hospitality operation with structured systems, trained teams, controlled costs, consistent service standards and sustainable business profitability."
      },
      {
        title: "OPERATIONS MANAGEMENT TERMS & CONDITIONS",
        body:
          "1. MILA Hospitality Consultant shall conduct periodic operational reviews, SOP compliance checks, inventory controls, and management reporting as per the agreed scope.\n" +
          "2. Work will commence upon written approval and receipt of the agreed advance or monthly retainer payment.\n" +
          "3. Financial and operational improvements depend on timely implementation of MILA's recommendations and full transparency of POS, inventory, and operational records by the client.\n" +
          "4. Additional services outside the approved scope will be quoted separately."
      }
    ]
  };

  const RECRUITMENT_TALENT_TEMPLATE = {
    docType: "PROPOSAL_QUOTE",
    projectTitle: "RECRUITMENT & TALENT ACQUISITION SERVICES",
    notes:
      "SCOPE OF SERVICES\n" +
      "MILA Hospitality Consultant provides end-to-end hospitality recruitment solutions to identify, source and place qualified, skilled and experienced professionals according to the client's operational requirements.",
    items: [
      {
        title: "1. Manpower Requirement Assessment",
        description:
          "• Understanding business requirements and staffing needs.\n" +
          "• Identifying departmental manpower requirements.\n" +
          "• Preparing job descriptions and defining job responsibilities.\n" +
          "• Recommending suitable staffing structures.",
        sac: "998511",
        qty: 1,
        rate: 0
      },
      {
        title: "2. Candidate Sourcing & Talent Acquisition",
        description:
          "• Sourcing candidates through professional networks and recruitment channels.\n" +
          "• Hiring for hotels, restaurants, cafés, bars, breweries and hospitality establishments.\n" +
          "• Building a database of skilled and experienced hospitality professionals.\n" +
          "• Identifying suitable candidates based on job specifications.",
        sac: "998511",
        qty: 1,
        rate: 0
      },
      {
        title: "3. Candidate Screening & Shortlisting",
        description:
          "• Reviewing CVs and professional profiles.\n" +
          "• Screening candidates based on experience, skills and qualifications.\n" +
          "• Conducting preliminary telephonic interviews.\n" +
          "• Shortlisting suitable profiles for client interviews.",
        sac: "998511",
        qty: 1,
        rate: 0
      },
      {
        title: "4. Interview Coordination & Selection",
        description:
          "• Scheduling interviews between candidates and clients.\n" +
          "• Coordinating interview processes.\n" +
          "• Collecting client feedback.\n" +
          "• Assisting in final candidate selection.",
        sac: "998511",
        qty: 1,
        rate: 0
      },
      {
        title: "5. Hospitality-Specific Recruitment",
        description:
          "• Executive Chefs and Sous Chefs.\n" +
          "• Kitchen Staff and Commis Chefs.\n" +
          "• Restaurant Managers and Operations Managers.\n" +
          "• Bar Managers, Bartenders and Mixologists.\n" +
          "• F&B Managers and Service Staff.\n" +
          "• Café Managers and Baristas.\n" +
          "• Guest Relations and Front Office Professionals.\n" +
          "• Stewards, Housekeeping and Support Staff.\n" +
          "• Sales, Marketing and Administrative Professionals.",
        sac: "998511",
        qty: 1,
        rate: 0
      },
      {
        title: "6. Offer & Joining Coordination",
        description:
          "• Assisting with salary negotiations and offer coordination.\n" +
          "• Following up on candidate acceptance.\n" +
          "• Coordinating joining dates.\n" +
          "• Maintaining communication with candidates and clients.",
        sac: "998511",
        qty: 1,
        rate: 0
      },
      {
        title: "7. Post-Placement Follow-Up",
        description:
          "• Checking candidate joining status.\n" +
          "• Following up with clients and candidates.\n" +
          "• Monitoring initial placement feedback.\n" +
          "• Providing replacement support as per mutually agreed terms and conditions.",
        sac: "998511",
        qty: 1,
        rate: 0
      }
    ],
    termsClauses: [
      {
        title: "OBJECTIVE",
        body:
          "To connect hospitality businesses with the right talent, reduce hiring time, improve workforce quality and build reliable teams that contribute to long-term business success."
      },
      {
        title: "COMMERCIAL TERMS",
        body:
          "Recruitment fees, payment milestones, replacement period, candidate guarantee conditions and other applicable charges will be mutually agreed upon and mentioned separately in the quotation."
      }
    ]
  };

  const KATHE_COFFEE_PROPOSAL_TEMPLATE = {
    docType: "PROPOSAL_ONLY",
    issueDate: "2026-12-23",
    clientCompany: "Kathe Specialty Coffee",
    clientName: "",
    clientAddress: "HSR Layout and Basavanagudi, Bengaluru",
    projectTitle: "Proposal and Scope of Deliverables: Kathe Specialty Coffee (12-Week Engagement)",
    notes:
      "Prepared by: Chef Seemanta Baruah, MILA Hospitality Consultancy.\n" +
      "MILA Hospitality Consultancy proposes a 12-week engagement to rebuild Kathe's food and beverage menu around its coffee, and to train the existing team to run it. " +
      "The work runs in five phases: diagnosis, analysis, planning, implementing and managing. The new menu launches at HSR Layout first, and the agreed standards then go to Basavanagudi. " +
      "Kathe's team continues to run the cafe throughout. MILA brings the method, the standards and the coaching.",
    acceptanceNote:
      "We have reviewed and approved the above Proposal and Scope of Deliverables for Kathe Specialty Coffee. Next steps: meet at HSR Layout to finalise scope, agree commercials & start date, share Week 1 records, and begin Phase 1 Diagnosis.",
    items: [
      {
        title: "Summary & Outcomes (12-Week Engagement)",
        description:
          "By the end of the 12-week engagement, Kathe will have:\n" +
          "• A revised vegetarian menu, engineered on its own sales and cost data and built for its target guests.\n" +
          "• Food pairings for each of its coffee blends.\n" +
          "• Costed recipes, a production plan and a procurement plan.\n" +
          "• In-house trainers who can teach the standards to new staff.\n" +
          "• A weekly review that tracks average per cover (APC), cost of goods sold (COGS), wastage and service speed.\n" +
          "Kathe's team continues to run the cafe throughout. MILA brings the method, the standards and the coaching.",
        sac: "",
        qty: 1,
        rate: 0
      },
      {
        title: "Kathe Today (Initial Public Reading)",
        description:
          "Kathe is a vegetarian specialty coffee cafe that describes itself as a space \"somewhere between home and office\". Its guests include remote workers, students and friends meeting up. This first reading uses public information only; Kathe's own data will confirm or correct it.\n" +
          "• Broad menu for a small cafe: The published menu lists 61 items and 9 combos — 29 beverages, 20 savoury dishes and 12 bakes and desserts. Sales and margin data will show which ones earn their place.\n" +
          "• Missing coffee story: The menu does not name the beans, roast or house blends, and it does not suggest food to go with them.\n" +
          "• Channel price gap: A cappuccino is ₹189 on the website and ₹227 on Kathe's Google listing. The gap should be a deliberate choice.\n" +
          "• Good ratings, room on consistency: Kathe holds 4.5 from 95 ratings on District, with praise for its calm, work-friendly feel. Of the six reviews shown there, one mentions slow service and one an over-sweet matcha.",
        sac: "",
        qty: 1,
        rate: 0
      },
      {
        title: "Nearby Cafes & Current Market Trends (HSR Layout & Basavanagudi)",
        description:
          "Nearby cafes in HSR Layout compete on workspace, food range or roasting credentials. A clear pairing of specialty coffee with vegetarian food is an opening for Kathe to test:\n" +
          "• Kathe, 27th Main — Vegetarian menu, quiet solo work (Approx. ₹800 for two)\n" +
          "• Beanlore Coffee Roasters, 17th Cross — Own roastery, calling pods (Approx. ₹800 for two)\n" +
          "• Blue Tokai, 19th Main — National roaster, coffee and cookie combos (Approx. ₹600 for two)\n" +
          "• Big Bean Cafe, 19th Main — Pizzas, rice bowls, long hours (Approx. ₹600 for two)\n" +
          "• Cafe Hustle, 22nd Cross — Fuller food menu, garden seating (To be checked on visit)\n" +
          "• Tribes Coffee, 22nd Main — Vietnamese coffee, millet mocha, outdoor seating (To be checked on visit)\n" +
          "Four relevant trends:\n" +
          "• Matcha is now an everyday order, with strawberry, coconut and mango versions common and hojicha gaining interest.\n" +
          "• Drinks are getting less sweet, and texture matters as much as flavour in iced coffee.\n" +
          "• Guests want to know their coffee: where it was grown, and how it was processed and roasted.\n" +
          "• Food is driving repeat visits. Cafes are adding small plates, brunch and light meals to lift visits and bill values.\n" +
          "MILA will visit cafes around both outlets in the analysis phase (including Gandhi Bazaar / Basavanagudi) to compare menus, prices, portions and service.",
        sac: "",
        qty: 1,
        rate: 0
      },
      {
        title: "12-Week Scope Roadmap: Five Phases & Decision Gates",
        description:
          "Each phase closes with a decision by Kathe before the next one starts:\n" +
          "• Phase 1: Diagnosis (Weeks 1 to 2) — See how both outlets run today. Closes when Kathe agrees the list of issues and priorities.\n" +
          "• Phase 2: Analysis (Weeks 3 to 4) — Find out what sells, what earns and what the market offers. Closes when Kathe agrees the baselines and targets.\n" +
          "• Phase 3: Planning (Weeks 5 to 7) — Design the menu, pairings and operating plans. Closes when Kathe approves the menu, prices and plans.\n" +
          "• Phase 4: Implementing (Weeks 8 to 10) — Train the team and launch. Closes when the team runs the new menu to standard.\n" +
          "• Phase 5: Managing (Weeks 11 to 12) — Hold the results and hand over. Closes when in-house trainers and leads run the system on their own.",
        sac: "",
        qty: 1,
        rate: 0
      },
      {
        title: "Phase 1: Diagnosis (Weeks 1 to 2) — Deliverables 1 to 3",
        description:
          "1. Operations review — MILA observes kitchen, coffee bar and service at peak and quiet hours; times orders; checks stock, storage and wastage. Kathe receives: Findings report with issues ranked by impact.\n" +
          "2. Menu and team review — MILA tastes the current menu and coffee; reviews recipes, portions, roles and skills. Kathe receives: Menu quality notes and a skill record for each person.\n" +
          "3. Data collection and weekly review set-up — MILA gathers sales, purchase and stock records and starts the weekly review. Kathe receives: Data checklist, first performance sheet and review format.",
        sac: "",
        qty: 1,
        rate: 0
      },
      {
        title: "Phase 2: Analysis (Weeks 3 to 4) — Deliverables 4 to 6",
        description:
          "4. Past business cycles — MILA studies item sales, bills and costs by month, weekday, time of day, outlet and channel. Kathe receives: Report on what sells, what earns and where demand dips, with APC and COGS baselines.\n" +
          "5. Competitors, trends and target guests — MILA visits nearby cafes at both outlets; compares range, price, portion and service; profiles Kathe's guests by time of day. Kathe receives: Comparison sheet, guest profiles and a list of gaps Kathe can own.\n" +
          "6. Menu engineering — MILA ranks every item by popularity and contribution margin. Kathe receives: Item-by-item decision sheet: keep, rework, reprice or remove.",
        sac: "",
        qty: 1,
        rate: 0
      },
      {
        title: "Phase 3: Planning (Weeks 5 to 7) — Deliverables 7 to 10",
        description:
          "7. New menu for the target guests — MILA develops, trials and tastes dishes and drinks for remote workers, students and social groups. Kathe receives: Final menu, costed standard recipes, dine-in and delivery prices, and a menu layout brief.\n" +
          "8. Coffee and food pairing — MILA tastes each blend with Kathe's baristas and matches it to food. Kathe receives: Pairing guide, pairing combos and short scripts for the service team.\n" +
          "9. Production and procurement plan — MILA sets batch sizes, prep schedules, shelf life and par levels; writes ingredient specifications; compares vendors. Kathe receives: Production calendar, prep sheets, vendor comparison and ordering calendar.\n" +
          "10. Teamwork and promotion plan — MILA defines shift roles, handovers and peak-hour cover; plans launch promotions with the marketing team. Kathe receives: Role cards, shift plan, training calendar and promotion calendar.",
        sac: "",
        qty: 1,
        rate: 0
      },
      {
        title: "Phase 4: Implementing (Weeks 8 to 10) — Deliverables 11 to 13",
        description:
          "11. Staff and methodology training — MILA runs practical sessions on recipes, coffee and beverage method, hygiene, service and suggestive selling. Kathe receives: Training manuals and an updated skill record for each person.\n" +
          "12. Efficient cooking and beverage preparation — MILA reworks station layout, prep and order flow; coaches the team during live service. Kathe receives: Station plans, ticket-time targets, and opening and closing checklists.\n" +
          "13. Menu launch and promotion — Soft launch at HSR Layout, adjust, then full launch with promotions featuring the team and products. Kathe receives: Launched menu, launch checklist and promotion results.",
        sac: "",
        qty: 1,
        rate: 0
      },
      {
        title: "Phase 5: Managing (Weeks 11 to 12) — Deliverables 14 to 16",
        description:
          "14. Train the trainer — MILA coaches in-house trainers for kitchen, coffee bar and service, starting in Phase 4. Kathe receives: In-house trainers signed off to teach and a kit for training new staff.\n" +
          "15. Performance management — MILA reviews APC, COGS, wastage and ticket times with the leads; corrects recipes, prices and stock levels. Kathe receives: Weekly performance sheet and an action tracker the team can run alone.\n" +
          "16. Basavanagudi rollout and handover — Carry the agreed standards to the second outlet; audit both outlets. Kathe receives: Audit results, final report and a plan for the next menu cycle.",
        sac: "",
        qty: 1,
        rate: 0
      }
    ],
    termsClauses: [
      {
        title: "Pairing: Starting Ideas (Finalised After Tasting Kathe's Blends)",
        body:
          "• Espresso or Americano, darker roast — Bitterness cuts through richness → Pair with: Brownie, tiramisu cup.\n" +
          "• Flat white or cappuccino — Milk softens spice and carries butter → Pair with: Almond croissant, three cheese chilli toast.\n" +
          "• Citrus cold brew — Acidity refreshes the palate → Pair with: Pesto paneer pizza, garlic mushroom toast.\n" +
          "• Vietnamese iced coffee — Sweet, strong cup balances salt → Pair with: Peri peri fries, crispy aloo burger.\n" +
          "• Classic iced matcha latte — Grassy notes suit light, tangy food → Pair with: Cheesecake slice, hummus veg toast."
      },
      {
        title: "How MILA and the Kathe Team Work Together",
        body:
          "MILA and Kathe work as one team with clear ownership: Kathe decides and operates, and MILA designs, coaches and checks. No change goes live during service until the people who will run it have practised it.\n" +
          "• Menu & Pricing — Kathe: Owner approves final menu & prices | MILA: Recommends, develops & costs.\n" +
          "• Kitchen & Coffee Bar — Kathe: Runs daily production & service | MILA: Sets method, trains & observes.\n" +
          "• Coffee & Blends — Kathe: Head barista & roaster lead coffee quality | MILA: Builds food pairings with them.\n" +
          "• Purchasing — Kathe: Places orders & manages vendors | MILA: Sets specifications, par levels & comparisons.\n" +
          "• People — Kathe: Hiring, rosters & discipline | MILA: Skill assessment, training & coaching.\n" +
          "• Marketing — Kathe: Creates & publishes content, runs offers | MILA: Supplies product stories, launch dates & staff features.\n" +
          "• Data — Kathe: Shares sales, purchase & stock records | MILA: Analyses & presents findings."
      },
      {
        title: "The Working Week & Promotions with the Marketing Team",
        body:
          "Operating Cadence:\n" +
          "• Start of each shift (Shift lead & team): 10-minute briefing — specials, stock, targets, one skill point.\n" +
          "• Weekly (Owner/manager, kitchen, coffee bar & service leads, MILA): 45–60 min performance review with action owners & dates.\n" +
          "• Weekly (In-house trainers, MILA): Train-the-trainer coaching session.\n" +
          "• Weekly (Marketing team, one outlet lead, MILA): Marketing check-in on next two weeks of promotions.\n" +
          "• Monthly (Owner, MILA): Review of results, menu performance and key decisions.\n" +
          "Promotions Planned Together (each costed before launch & reviewed weekly on sales, APC & margin):\n" +
          "• A \"blend and bite\" pairing of the month, introduced by the barista who chose it.\n" +
          "• Short videos of the team making a new dish or drink.\n" +
          "• A weekday work-friendly offer built around quieter hours.\n" +
          "• Guided tastings at each outlet for regular guests."
      },
      {
        title: "What We Will Measure (11 Core KPIs)",
        body:
          "Baselines and targets are set together at the end of Phase 2 (Analysis):\n" +
          "• Average per cover (APC) — Net dine-in sales ÷ number of guests (Weekly).\n" +
          "• Average order value — Net takeaway & delivery sales ÷ number of orders (Weekly).\n" +
          "• COGS % — (Opening stock + purchases − closing stock) ÷ net sales, food & beverage separately (Weekly).\n" +
          "• Recipe cost vs actual cost — Actual COGS − theoretical COGS from recipes & items sold (Monthly).\n" +
          "• Contribution margin by item — Selling price before tax − ingredient & packaging cost (Monthly).\n" +
          "• Wastage — Value of items discarded ÷ net sales (Weekly).\n" +
          "• Pairing uptake — Bills with both a coffee and a food item ÷ all bills (Weekly).\n" +
          "• Ticket time — Minutes from order to serving, drinks & food separately (Weekly).\n" +
          "• Sales per labour hour — Net sales ÷ staff hours worked (Monthly).\n" +
          "• Training progress — Staff signed off on each skill ÷ staff who need it (Monthly).\n" +
          "• Guest ratings — Google, Zomato, Swiggy & District scores and recurring comments (Monthly)."
      },
      {
        title: "What We Need from Kathe (Week 1 Records)",
        body:
          "The analysis of past cycles depends on these records, ideally in Week 1 (if 12 months are not available, MILA will work with what exists and note any gaps):\n" +
          "• Item-wise sales, bills and guest counts for the last 12 months, by outlet and channel.\n" +
          "• Purchase bills, vendor rates and stock counts for the same period.\n" +
          "• Current recipes and portion sizes.\n" +
          "• Details of each coffee blend: origin, roast, brew recipe and supplier.\n" +
          "• Staff list, roles and shift rosters.\n" +
          "• Equipment list and kitchen & coffee bar layout for each outlet.\n" +
          "• Marketing calendar and results of past offers.\n" +
          "• One person at each outlet who can make day-to-day decisions with MILA."
      },
      {
        title: "Engagement Governance, Confidentiality & Next Steps",
        body:
          "• Term: 12 weeks from mutually agreed start date (on-site schedule, deliverables ownership, notice period & commercial quotation to be agreed separately upon scope sign-off).\n" +
          "• Direct Project Expenses: Ingredients for trials, equipment, printing, photography and paid promotion are paid by Kathe and approved in advance.\n" +
          "• Confidentiality & Compliance: Kathe's sales figures, recipes, vendor rates and staff information stay strictly confidential during and after the engagement. Daily operations, statutory licences and food safety compliance remain Kathe's responsibility.\n" +
          "Next Steps:\n" +
          "1. Meet at the HSR Layout outlet to go through this scope and adjust it.\n" +
          "2. Agree the commercials and start date.\n" +
          "3. Kathe shares the Week 1 records listed above, and the Diagnosis phase begins."
      }
    ]
  };

  const DEFAULT_ACCEPTANCE_NOTE =
    "We hereby accept and confirm the above Proposal & Quotation, Scope of Work, Payment Terms, and Terms & Conditions.";

  const DEFAULT_PROPOSAL_ONLY_ACCEPTANCE_NOTE =
    "We have reviewed and approved the above Proposal, Scope of Work, and Deliverables. Please proceed to share the commercial quotation.";

  const DEFAULT_PROPOSAL_ONLY_CLAUSES = [
    {
      title: "Key Deliverables",
      body: "MILA Hospitality Consultant will deliver all structured consultancy outputs, blueprints, operational SOP manuals, training guides, and review documentation detailed in the Scope of Work above."
    },
    {
      title: "Execution Approach & Milestones",
      body: "Project execution follows structured milestone phases with regular leadership check-ins, site or virtual reviews, and clear operational handovers at every stage."
    },
    {
      title: "Client Inputs & Site Readiness",
      body: "Timely sharing of property details, brand brief, operational access, and stakeholder approvals helps keep every project milestone smoothly on schedule."
    },
    {
      title: "Confidentiality & Next Steps",
      body: "All concepts, recipes, SOP manuals, and project details shared by both parties remain strictly confidential. Upon approval of this scope, MILA will issue a separate commercial quotation and execution schedule."
    }
  ];

  function cloneDefaultQuoteClauses() {
    return DEFAULT_QUOTE_CLAUSES.map((c) => ({ id: uid(), title: c.title, body: c.body }));
  }

  function cloneDefaultProposalOnlyClauses() {
    return DEFAULT_PROPOSAL_ONLY_CLAUSES.map((c) => ({ id: uid(), title: c.title, body: c.body }));
  }

  function isProposalOnlyDoc(doc) {
    return Boolean(doc && doc.docType === "PROPOSAL_ONLY");
  }

  function getEffectiveQuoteClauses(doc) {
    if (doc && Array.isArray(doc.termsClauses)) {
      return doc.termsClauses;
    }
    if (isProposalOnlyDoc(doc)) {
      return cloneDefaultProposalOnlyClauses();
    }
    const base = cloneDefaultQuoteClauses();
    const customLegacy = doc && typeof doc.terms === "string" ? doc.terms.trim() : "";
    if (customLegacy && customLegacy !== DEFAULT_QUOTATION_TERMS.trim()) {
      base[0] = { id: uid(), title: "Payment Terms & Special Conditions", body: customLegacy };
    }
    return base;
  }

  function loadStudioTermsClauses() {
    const active = loadJson("mila_terms_active_draft_v1", null);
    if (active && Array.isArray(active.clauses) && active.clauses.length) {
      return active.clauses.map((c) => ({ id: uid(), title: c.title || "Clause", body: c.body || "" }));
    }
    const saved = loadJson("mila_terms_records_v1", []);
    if (Array.isArray(saved) && saved.length && Array.isArray(saved[0].clauses) && saved[0].clauses.length) {
      return saved[0].clauses.map((c) => ({ id: uid(), title: c.title || "Clause", body: c.body || "" }));
    }
    return null;
  }

  function isQuotationDoc(doc) {
    return Boolean(doc && (doc.recordKind === "quotation" || ["QUOTATION", "PROPOSAL_QUOTE", "PROPOSAL_ONLY", "ESTIMATE"].includes(doc.docType)));
  }

  function getStatusLabel(doc) {
    const list = isQuotationDoc(doc) ? QUOTATION_STATUS_OPTIONS : STATUS_OPTIONS;
    const found = list.find((s) => s.id === (doc && doc.status)) || STATUS_OPTIONS.find((s) => s.id === (doc && doc.status));
    return found ? found.label : "Draft";
  }

  const CURRENCIES = [
    { code: "INR", symbol: "₹", pdfSymbol: "Rs. ", locale: "en-IN", major: "Rupees", minor: "Paise" },
    { code: "USD", symbol: "$", pdfSymbol: "$", locale: "en-US", major: "Dollars", minor: "Cents" },
    { code: "EUR", symbol: "€", pdfSymbol: "EUR ", locale: "en-IE", major: "Euros", minor: "Cents" },
    { code: "GBP", symbol: "£", pdfSymbol: "GBP ", locale: "en-GB", major: "Pounds", minor: "Pence" },
    { code: "AED", symbol: "AED ", pdfSymbol: "AED ", locale: "en-AE", major: "Dirhams", minor: "Fils" }
  ];

  const TAX_MODES = [
    { id: "NONE", label: "No Tax" },
    { id: "CGST_SGST", label: "CGST + SGST" },
    { id: "IGST", label: "IGST" },
    { id: "CUSTOM", label: "Tax / VAT" }
  ];

  const HOSPITALITY_PRESETS = [
    {
      label: "+ Pre-Opening Consultancy",
      title: "Pre-Opening Hospitality Consultancy",
      description: "Concept positioning, operational blueprint, pre-opening roadmap & launch readiness.",
      sac: "998311",
      qty: 1,
      rate: 150000
    },
    {
      label: "+ Restaurant & Bar Concept",
      title: "Restaurant & Bar Concept Development",
      description: "Spatial flow planning, F&B positioning, menu architecture & guest experience design.",
      sac: "998311",
      qty: 1,
      rate: 120000
    },
    {
      label: "+ Mixology Program",
      title: "Signature Mixology & Beverage Program",
      description: "Bespoke cocktail curation, costing sheets, glassware specs & bar team training.",
      sac: "998311",
      qty: 1,
      rate: 75000
    },
    {
      label: "+ Executive Recruitment",
      title: "Executive Hospitality Recruitment Fee",
      description: "Sourcing, screening & placement of senior hospitality / culinary / F&B leadership.",
      sac: "998511",
      qty: 1,
      rate: 60000
    },
    {
      label: "+ Staff Training & SOPs",
      title: "Hospitality Staff Training & SOP Manual",
      description: "Service excellence workshops, grooming standards & department SOP manuals.",
      sac: "999293",
      qty: 1,
      rate: 45000
    },
    {
      label: "+ Monthly Retainer",
      title: "Monthly Operational Advisory Retainer",
      description: "Ongoing quality audits, P&L review, vendor optimization & management support.",
      sac: "998311",
      qty: 1,
      rate: 50000
    }
  ];

  const DEFAULT_BUSINESS = {
    name: "MILA Hospitality Consultant",
    tagline: "Luxury Hospitality Consultancy & Executive Recruitment",
    email: "info@milahospitalityconsultant.in",
    phone: "+91 91879 42421",
    website: "milahospitalityconsultant.in",
    address: "India — Pan-India Luxury Hospitality Advisory",
    gstin: "",
    pan: "",
    udyamNumber: "",
    bankName: "",
    accountName: "MILA Hospitality Consultant",
    accountNumber: "",
    ifsc: "",
    upiId: "",
    signatoryName: "Authorized Signatory",
    signatoryRole: "MILA Hospitality Consultant",
    logoDataUrl: "",
    signatureDataUrl: "",
    invoicePrefix: "MILA",
    defaultCurrency: "INR",
    defaultTaxMode: "NONE",
    defaultTaxRate: 18,
    paperStyle: "bond",
    defaultTerms:
      "1. Payment is due within 7 days of invoice date unless otherwise agreed in writing.\n" +
      "2. Please quote the Invoice Number when paying via NEFT / IMPS / UPI.\n" +
      "3. All consultancy deliverables remain subject to MILA Hospitality Consultant terms."
  };

  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      Object.entries(props).forEach(([k, v]) => {
        if (v === null || v === undefined) return;
        if (k === "className") node.className = v;
        else if (k === "text") node.textContent = String(v);
        else if (k === "onClick") node.addEventListener("click", v);
        else if (k === "onInput") node.addEventListener("input", v);
        else if (k === "onChange") node.addEventListener("change", v);
        else if (["type", "value", "placeholder", "checked", "disabled", "required", "min", "max", "step", "rows", "accept", "src", "alt", "title"].includes(k)) {
          node[k] = v;
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (children !== undefined && children !== null) {
      const appendSafe = (child) => {
        if (child === null || child === undefined || child === false) return;
        if (Array.isArray(child)) child.forEach(appendSafe);
        else if (typeof child === "string" || typeof child === "number") node.appendChild(document.createTextNode(String(child)));
        else node.appendChild(child);
      };
      appendSafe(children);
    }
    return node;
  }

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function uid() {
    return "inv_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function addDaysIso(iso, days) {
    const d = iso ? new Date(iso + "T00:00:00") : new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function formatDisplayDate(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso + "T00:00:00");
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    } catch {
      return iso;
    }
  }

  function loadJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      if (window.MilaBillingCloudSync && typeof window.MilaBillingCloudSync.pushKey === "function") {
        window.MilaBillingCloudSync.pushKey(key, value);
      }
      return true;
    } catch {
      return false;
    }
  }

  function getCurrencyMeta(code) {
    return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
  }

  function formatMoney(amount, currencyCode) {
    const meta = getCurrencyMeta(currencyCode || "INR");
    const num = Number(amount) || 0;
    const formatted = Math.abs(num).toLocaleString(meta.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return (num < 0 ? "-" : "") + meta.symbol + formatted;
  }

  function numberToWords(amount, currencyCode) {
    const meta = getCurrencyMeta(currencyCode || "INR");
    const safe = Math.max(0, Math.round((Number(amount) || 0) * 100) / 100);
    const whole = Math.floor(safe);
    const fraction = Math.round((safe - whole) * 100);

    const ones = [
      "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
      "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
      "Seventeen", "Eighteen", "Nineteen"
    ];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    function twoDigits(n) {
      if (n === 0) return "";
      if (n < 20) return ones[n];
      return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    }

    function threeDigits(n) {
      const h = Math.floor(n / 100);
      const r = n % 100;
      let out = "";
      if (h) out += ones[h] + " Hundred";
      if (r) out += (out ? " " : "") + twoDigits(r);
      return out;
    }

    function convertIndian(n) {
      if (n === 0) return "Zero";
      const parts = [];
      const crore = Math.floor(n / 10000000);
      n %= 10000000;
      const lakh = Math.floor(n / 100000);
      n %= 100000;
      const thousand = Math.floor(n / 1000);
      n %= 1000;
      if (crore) parts.push(convertIndian(crore) + " Crore");
      if (lakh) parts.push(twoDigits(lakh) + " Lakh");
      if (thousand) parts.push(twoDigits(thousand) + " Thousand");
      if (n) parts.push(threeDigits(n));
      return parts.join(" ");
    }

    function convertIntl(n) {
      if (n === 0) return "Zero";
      const scales = ["", "Thousand", "Million", "Billion"];
      const parts = [];
      let i = 0;
      while (n > 0 && i < scales.length) {
        const chunk = n % 1000;
        if (chunk) parts.unshift(threeDigits(chunk) + (scales[i] ? " " + scales[i] : ""));
        n = Math.floor(n / 1000);
        i += 1;
      }
      return parts.join(" ");
    }

    const words = meta.code === "INR" ? convertIndian(whole) : convertIntl(whole);
    let result = `${meta.major} ${words}`;
    if (fraction > 0) result += ` and ${twoDigits(fraction)} ${meta.minor}`;
    return result + " Only";
  }

  function calculateTotals(inv) {
    if (isProposalOnlyDoc(inv)) {
      return {
        subtotal: 0,
        discountAmount: 0,
        taxRate: 0,
        taxAmount: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        grandTotal: 0,
        amountPaid: 0,
        balanceDue: 0
      };
    }
    const items = Array.isArray(inv.items) ? inv.items : [];
    const subtotal = items.reduce((sum, it) => sum + (Math.max(0, Number(it.qty) || 0) * Math.max(0, Number(it.rate) || 0)), 0);
    const discVal = Math.max(0, Number(inv.discountValue) || 0);
    const discountAmount = inv.discountType === "PERCENT"
      ? subtotal * (Math.min(100, discVal) / 100)
      : Math.min(subtotal, discVal);
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxRate = inv.taxMode === "NONE" ? 0 : Math.max(0, Math.min(100, Number(inv.taxRate) || 0));
    const taxAmount = taxable * (taxRate / 100);
    const grandTotal = taxable + taxAmount;
    const amountPaid = Math.max(0, Number(inv.amountPaid) || 0);
    const balanceDue = Math.max(0, grandTotal - amountPaid);
    return {
      subtotal,
      discountAmount,
      taxRate,
      taxAmount,
      cgstAmount: inv.taxMode === "CGST_SGST" ? taxAmount / 2 : 0,
      sgstAmount: inv.taxMode === "CGST_SGST" ? taxAmount / 2 : 0,
      igstAmount: inv.taxMode === "IGST" ? taxAmount : 0,
      grandTotal,
      amountPaid,
      balanceDue
    };
  }

  function getDocLabel(id) {
    const found = DOC_TYPES.find((d) => d.id === id);
    return found ? found.label : "TAX INVOICE";
  }

  function autoGrow(ta) {
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.max(24, ta.scrollHeight) + "px";
  }

  function markEmptyClass(node, val) {
    if (!node) return;
    if (String(val || "").trim()) node.classList.remove("is-empty");
    else node.classList.add("is-empty");
  }

  function compressImageFile(file, maxEdge) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("Please select an image file."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read image."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image."));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxEdge || h > maxEdge) {
            const scale = maxEdge / Math.max(w, h);
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/png", 0.88));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // =========================================================================
  // REAL A4 PDF FILE GENERATOR (Pure JS — Zero external CDN, 100% offline-safe)
  // Renders a crisp 150-DPI luxury MILA A4 canvas & wraps it as valid PDF 1.4
  // =========================================================================
  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const rawLines = String(text || "").split(/\r?\n/);
    const out = [];
    rawLines.forEach((raw) => {
      const words = raw.split(/\s+/).filter(Boolean);
      if (!words.length) { out.push(""); return; }
      let line = words[0];
      for (let i = 1; i < words.length; i += 1) {
        const candidate = line + " " + words[i];
        if (ctx.measureText(candidate).width <= maxWidth) {
          line = candidate;
        } else {
          out.push(line);
          line = words[i];
        }
      }
      out.push(line);
    });
    return out;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function buildMultiPagePdfFromJpegs(pages) {
    const encoder = new TextEncoder();
    const chunks = [];
    let offset = 0;

    function pushStr(str) {
      const bytes = encoder.encode(str);
      chunks.push(bytes);
      offset += bytes.length;
    }

    function pushBytes(u8) {
      chunks.push(u8);
      offset += u8.length;
    }

    // PDF 1.4 Header + binary marker
    pushStr("%PDF-1.4\n");
    pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const offsets = [0]; // obj 0 free entry
    const pageKids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ");

    // 1: Catalog
    offsets.push(offset);
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    // 2: Pages
    offsets.push(offset);
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageKids}] /Count ${pages.length} >>\nendobj\n`);

    pages.forEach((pg, i) => {
      const pageObj = 3 + i * 3;
      const imgObj = 4 + i * 3;
      const cntObj = 5 + i * 3;
      const imName = `Im${i}`;

      // Page (A4 = 595.28 x 841.89 pt)
      offsets.push(offset);
      pushStr(
        `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /${imName} ${imgObj} 0 R >> >> /Contents ${cntObj} 0 R >>\nendobj\n`
      );

      // Image XObject (JPEG DCTDecode)
      offsets.push(offset);
      pushStr(
        `${imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pg.width} /Height ${pg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.bytes.length} >>\nstream\n`
      );
      pushBytes(pg.bytes);
      pushStr("\nendstream\nendobj\n");

      // Page Content Stream
      const contentStream = `q 595.28 0 0 841.89 0 0 cm /${imName} Do Q\n`;
      offsets.push(offset);
      pushStr(`${cntObj} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);
    });

    // xref table
    const xrefStart = offset;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr("0000000000 65535 f \n");
    for (let i = 1; i < offsets.length; i += 1) {
      pushStr(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
    }

    // trailer
    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

    const totalLen = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    chunks.forEach((c) => {
      out.set(c, pos);
      pos += c.length;
    });
    return new Blob([out], { type: "application/pdf" });
  }

  function canvasToJpegBytes(canvas) {
    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const b64 = jpegDataUrl.split(",")[1];
    const binStr = atob(b64);
    const jpegBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i += 1) {
      jpegBytes[i] = binStr.charCodeAt(i);
    }
    return jpegBytes;
  }

  async function generateInvoicePdfBlob(inv, biz, defaultLogoPath) {
    const W = 1240;
    const H = 1754;
    const isBond = !biz || biz.paperStyle !== "classic";
    const M = isBond ? 86 : 76;
    const CW = W - M * 2;
    const FOOTER_LIMIT = isBond ? (H - 112) : (H - 78);
    const t = calculateTotals(inv);
    const isProposalOnly = isProposalOnlyDoc(inv);
    const isQuote = isQuotationDoc(inv);
    const docTitleText = getDocLabel(inv.docType);

    const [logoImg, sigImg] = await Promise.all([
      loadImageSafe(biz.logoDataUrl || defaultLogoPath || "./icon-192.png"),
      loadImageSafe(biz.signatureDataUrl || "")
    ]);

    const canvases = [];
    let canvas;
    let ctx;

    function drawBondPaperBackdrop(c) {
      // Warm 100 GSM Executive Ivory Bond Paper base gradient
      const bgGrad = c.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#fdfaf1");
      bgGrad.addColorStop(0.5, "#fbf6e9");
      bgGrad.addColorStop(1, "#f9f2e1");
      c.fillStyle = bgGrad;
      c.fillRect(0, 0, W, H);

      // Subtle warm edge vignette (natural cotton bond paper depth)
      const vig = c.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.72);
      vig.addColorStop(0, "rgba(255, 253, 247, 0)");
      vig.addColorStop(1, "rgba(181, 152, 102, 0.08)");
      c.fillStyle = vig;
      c.fillRect(0, 0, W, H);

      // Authentic laid-bond horizontal watermark lines & ultra-fine cotton grain
      c.save();
      c.strokeStyle = "rgba(166, 138, 86, 0.045)";
      c.lineWidth = 1;
      for (let ly = 24; ly < H; ly += 14) {
        c.beginPath();
        c.moveTo(0, ly);
        c.lineTo(W, ly);
        c.stroke();
      }
      // Fine deterministic cotton-fiber flecks (zero randomness flicker)
      c.fillStyle = "rgba(155, 126, 76, 0.055)";
      for (let i = 0; i < 420; i += 1) {
        const fx = ((i * 7919) % (W - 40)) + 20;
        const fy = ((i * 104729) % (H - 40)) + 20;
        const fw = (i % 3) + 1;
        c.fillRect(fx, fy, fw, 1.1);
      }
      c.restore();

      // Subtle Center Executive Crest Watermark
      c.save();
      const wmY = H * 0.51;
      if (logoImg) {
        c.globalAlpha = 0.048;
        const wmSize = 310;
        drawRoundedRect(c, (W - wmSize) / 2, wmY - wmSize / 2 - 24, wmSize, wmSize, 42);
        c.clip();
        c.drawImage(logoImg, (W - wmSize) / 2, wmY - wmSize / 2 - 24, wmSize, wmSize);
        c.restore();
        c.save();
      }
      c.globalAlpha = 0.055;
      c.textAlign = "center";
      c.fillStyle = "#7e5f2d";
      c.font = "bold 26px Georgia, serif";
      c.fillText((biz.name || "MILA HOSPITALITY CONSULTANT").toUpperCase(), W / 2, wmY + 174);
      c.restore();

      // Classic Executive Double-Line Bond Paper Border Frame
      const outPad = 32;
      const inPad = 42;
      c.strokeStyle = "#9d7b41";
      c.lineWidth = 2.4;
      c.strokeRect(outPad, outPad, W - outPad * 2, H - outPad * 2);

      c.strokeStyle = "#cbb07c";
      c.lineWidth = 1.1;
      c.strokeRect(inPad, inPad, W - inPad * 2, H - inPad * 2);

      // Architectural Gold Corner Flourishes (all 4 corners)
      const cornerLen = 30;
      c.strokeStyle = "#8a6830";
      c.lineWidth = 3.2;
      const corners = [
        [outPad, outPad, 1, 1],
        [W - outPad, outPad, -1, 1],
        [outPad, H - outPad, 1, -1],
        [W - outPad, H - outPad, -1, -1]
      ];
      corners.forEach(([cx, cy, dx, dy]) => {
        c.beginPath();
        c.moveTo(cx, cy + dy * cornerLen);
        c.lineTo(cx, cy);
        c.lineTo(cx + dx * cornerLen, cy);
        c.stroke();

        // Inner corner dot accent
        c.fillStyle = "#9d7b41";
        c.beginPath();
        c.arc(cx + dx * 16, cy + dy * 16, 2.5, 0, Math.PI * 2);
        c.fill();
      });

      // Top & Bottom Center Gold Diamond Filigree on Outer Border
      [outPad, H - outPad].forEach((dy) => {
        c.save();
        c.fillStyle = "#fdfaf1";
        c.fillRect(W / 2 - 22, dy - 7, 44, 14);
        c.fillStyle = "#9d7b41";
        c.beginPath();
        c.moveTo(W / 2, dy - 6);
        c.lineTo(W / 2 + 8, dy);
        c.lineTo(W / 2, dy + 6);
        c.lineTo(W / 2 - 8, dy);
        c.closePath();
        c.fill();
        c.restore();
      });
    }

    function createFreshPage(isContinuation) {
      canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext("2d");
      canvases.push(canvas);

      if (isBond) {
        drawBondPaperBackdrop(ctx);
      } else {
        // Crisp White A4 background
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);

        // Top Champagne Gold Ribbon
        const grad = ctx.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0, "#7e5f2d");
        grad.addColorStop(0.5, "#d6bd96");
        grad.addColorStop(1, "#7e5f2d");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, 16);
      }

      if (isContinuation) {
        const contY = isBond ? 86 : 58;
        ctx.textAlign = "left";
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 20px Georgia, serif";
        ctx.fillText(`${docTitleText}  —  ${inv.invoiceNumber || ""}`, M, contY);

        ctx.textAlign = "right";
        ctx.fillStyle = "#6e6558";
        ctx.font = "600 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(inv.clientCompany || inv.clientName || biz.name || "", W - M, contY);

        ctx.strokeStyle = "#d9c7a4";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(M, contY + 16);
        ctx.lineTo(W - M, contY + 16);
        ctx.stroke();
        return contY + 46;
      }
      return isBond ? 94 : 58;
    }

    let y = createFreshPage(false);

    // ---- TOP DOCUMENT TITLE BANNER (Centered above logo & details — never overlaps) ----
    ctx.textAlign = "center";
    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 32px Georgia, serif";
    const titleMetrics = ctx.measureText(docTitleText);
    const halfTitleW = Math.min(CW / 2 - 40, titleMetrics.width / 2 + 24);
    ctx.strokeStyle = "#dfd2b9";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(M, y - 10);
    ctx.lineTo(W / 2 - halfTitleW, y - 10);
    ctx.moveTo(W / 2 + halfTitleW, y - 10);
    ctx.lineTo(W - M, y - 10);
    ctx.stroke();
    ctx.fillText(docTitleText, W / 2, y);

    y += 22;
    ctx.strokeStyle = "#efe8da";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();

    // ---- HEADER (Left: MILA Crest & Company Details | Right: Status & Quote/Invoice Meta) ----
    y += 22;
    let brandTextX = M;
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, M, y, 104, 104, 18);
      ctx.fillStyle = "#141816";
      ctx.fill();
      ctx.clip();
      ctx.drawImage(logoImg, M, y, 104, 104);
      ctx.restore();
      ctx.strokeStyle = "#c9ac78";
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, M, y, 104, 104, 18);
      ctx.stroke();
      brandTextX = M + 124;
    }

    // Left: Company Details
    let leftY = y + 28;
    ctx.fillStyle = "#171410";
    ctx.font = "bold 31px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(biz.name || "MILA Hospitality Consultant", brandTextX, leftY);
    leftY += 25;

    if (biz.tagline) {
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(biz.tagline.toUpperCase(), brandTextX, leftY);
      leftY += 24;
    }

    ctx.fillStyle = "#4e473e";
    ctx.font = "17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const bizMetaLines = [];
    if (biz.address) bizMetaLines.push(...wrapCanvasText(ctx, biz.address, 520));
    const contactLine = [biz.phone, biz.email].filter(Boolean).join("   |   ");
    if (contactLine) bizMetaLines.push(contactLine);
    const cleanGstin = String(biz.gstin || "").trim();
    const validGstin = cleanGstin && !/@|\.in\b|\.com\b|http/i.test(cleanGstin) ? cleanGstin : "";
    const cleanPan = String(biz.pan || "").trim();
    const validPan = cleanPan && !/@|\.in\b|\.com\b|http/i.test(cleanPan) ? cleanPan : "";
    const regLine = [
      !isProposalOnly && validGstin ? `GSTIN: ${validGstin}` : "",
      !isProposalOnly && validPan ? `PAN: ${validPan}` : "",
      biz.website || ""
    ].filter(Boolean).join("   |   ");
    if (regLine) bizMetaLines.push(regLine);
    if (biz.udyamNumber) bizMetaLines.push(`MSME / Udyam Reg. No: ${biz.udyamNumber}`);

    bizMetaLines.slice(0, 5).forEach((line) => {
      ctx.fillText(line, brandTextX, leftY);
      leftY += 23;
    });

    // Right: Status Pill & Quotation/Invoice Metadata
    const rightX = W - M;
    let rightY = y + 22;
    ctx.textAlign = "right";

    const statusText = getStatusLabel(inv).toUpperCase();
    ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const pillW = ctx.measureText(statusText).width + 28;
    const isPositive = inv.status === "PAID" || inv.status === "APPROVED";
    const isNegative = inv.status === "OVERDUE" || inv.status === "DECLINED";
    const pillBg = isPositive ? "#eaf8f1" : (isNegative ? "#fdf0ee" : "#faf6ed");
    const pillBorder = isPositive ? "#9dd8ba" : (isNegative ? "#e9aca2" : "#d5c4a1");
    const pillInk = isPositive ? "#1b6f47" : (isNegative ? "#a33827" : "#7c5e2b");
    drawRoundedRect(ctx, rightX - pillW, rightY - 19, pillW, 28, 14);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.strokeStyle = pillBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = pillInk;
    ctx.fillText(statusText, rightX - 14, rightY);
    rightY += 34;

    const metaPairs = [
      [isProposalOnly ? "Proposal No:" : (isQuote ? "Quotation No:" : "Invoice No:"), inv.invoiceNumber || "—"],
      [isProposalOnly ? "Proposal Date:" : (isQuote ? "Quote Date:" : "Issue Date:"), formatDisplayDate(inv.issueDate)],
      inv.dueDate ? [isQuote ? "Valid Until:" : "Due Date:", formatDisplayDate(inv.dueDate)] : null
    ].filter(Boolean);

    metaPairs.forEach(([k, v]) => {
      ctx.font = "600 17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#766d5f";
      ctx.fillText(k, rightX - 215, rightY);
      ctx.font = "bold 17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#171410";
      ctx.fillText(v, rightX, rightY);
      rightY += 26;
    });

    y = Math.max(leftY, rightY, y + 114) + 16;
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();

    // ---- BILLED TO / PREPARED FOR & SUMMARY BOX ----
    y += 30;
    const partyStartY = y;
    ctx.textAlign = "left";
    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(isQuote ? "PREPARED FOR" : "BILLED TO", M, y);
    y += 30;

    ctx.fillStyle = "#171410";
    ctx.font = "bold 25px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(inv.clientCompany || inv.clientName || "Valued Client", M, y);
    y += 28;

    ctx.fillStyle = "#4e473e";
    ctx.font = "19px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const clientDetails = [];
    if (inv.clientName && inv.clientCompany) clientDetails.push(inv.clientName);
    if (inv.clientAddress) clientDetails.push(...wrapCanvasText(ctx, inv.clientAddress, 560));
    const cContact = [inv.clientPhone, inv.clientEmail].filter(Boolean).join("   |   ");
    if (cContact) clientDetails.push(cContact);
    if (!isProposalOnly && inv.clientGstin) clientDetails.push(`GSTIN: ${inv.clientGstin}`);

    clientDetails.slice(0, 5).forEach((line) => {
      ctx.fillText(line, M, y);
      y += 26;
    });

    // Right Summary Card
    const boxW = 420;
    const boxX = W - M - boxW;
    const boxH = isProposalOnly ? 132 : (inv.projectTitle ? 156 : 114);
    drawRoundedRect(ctx, boxX, partyStartY - 12, boxW, boxH, 14);
    ctx.fillStyle = "#faf7f0";
    ctx.fill();
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if (isProposalOnly) {
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("ENGAGEMENT PROPOSAL", boxX + 22, partyStartY + 18);

      ctx.fillStyle = "#171410";
      ctx.font = "bold 22px Georgia, serif";
      const summaryHeading = String(inv.summaryTitle || "").trim() || "Scope & Deliverables";
      const propTitleLines = wrapCanvasText(ctx, inv.projectTitle || summaryHeading, boxW - 44).slice(0, 2);
      let pty = partyStartY + 50;
      propTitleLines.forEach((ln) => {
        ctx.fillText(ln, boxX + 22, pty);
        pty += 28;
      });

      ctx.fillStyle = "#6e6558";
      ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const propCaption = inv.dueDate
        ? `${summaryHeading}  •  Valid until ${formatDisplayDate(inv.dueDate)}`
        : summaryHeading;
      ctx.fillText(propCaption, boxX + 22, partyStartY + 106, boxW - 44);
    } else {
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const payableTitle = isQuote
        ? (inv.status === "APPROVED" ? "APPROVED ESTIMATE" : "ESTIMATED TOTAL")
        : (inv.status === "PAID" ? "AMOUNT PAID" : (t.amountPaid > 0 ? "BALANCE DUE" : "TOTAL PAYABLE"));
      ctx.fillText(payableTitle, boxX + 22, partyStartY + 18);

      ctx.fillStyle = "#171410";
      ctx.font = "bold 36px Georgia, serif";
      ctx.fillText(
        formatMoney(isQuote || inv.status === "PAID" ? t.grandTotal : t.balanceDue, inv.currency),
        boxX + 22,
        partyStartY + 62
      );

      ctx.fillStyle = "#6e6558";
      ctx.font = "17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const dueCaption = isQuote
        ? (inv.status === "APPROVED"
            ? "Approved by client — Ready to proceed"
            : (inv.dueDate ? `Valid until ${formatDisplayDate(inv.dueDate)}` : "Subject to MILA consultancy terms"))
        : (inv.status === "PAID"
            ? "Settled in full — Thank you"
            : (inv.dueDate ? `Payable by ${formatDisplayDate(inv.dueDate)}` : "Payable upon receipt"));
      ctx.fillText(dueCaption, boxX + 22, partyStartY + 88);

      if (inv.projectTitle) {
        ctx.strokeStyle = "#e7decb";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(boxX + 20, partyStartY + 104);
        ctx.lineTo(boxX + boxW - 20, partyStartY + 104);
        ctx.stroke();
        ctx.fillStyle = "#171410";
        ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        const projLine = wrapCanvasText(ctx, `Project: ${inv.projectTitle}`, boxW - 44)[0] || "";
        ctx.fillText(projLine, boxX + 22, partyStartY + 130);
      }
    }

    y = Math.max(y, partyStartY + boxH) + 28;

    // ---- LINE ITEMS / SCOPE OF WORK TABLE ----
    const colNumX = M + 24;
    const colDescX = M + 66;
    const colSacX = M + 635;
    const colQtyX = M + 740;
    const colRateX = M + 900;
    const colAmtX = W - M - 16;

    function drawTableHeaderBar() {
      ctx.fillStyle = "#171511";
      drawRoundedRect(ctx, M, y, CW, 48, 8);
      ctx.fill();

      ctx.fillStyle = "#ead5b0";
      ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("#", colNumX, y + 30);
      ctx.textAlign = "left";
      const tableColHeading = isProposalOnly
        ? (String(inv.tableHeaderTitle || "").trim() || "Scope of Work & Deliverables").toUpperCase()
        : "SERVICE / DESCRIPTION";
      ctx.fillText(tableColHeading, colDescX, y + 30, isProposalOnly ? (CW - 92) : 510);
      if (!isProposalOnly) {
        ctx.textAlign = "center";
        ctx.fillText("SAC", colSacX, y + 30);
        ctx.textAlign = "right";
        ctx.fillText("QTY", colQtyX, y + 30);
        ctx.fillText("RATE", colRateX, y + 30);
        ctx.fillText("AMOUNT", colAmtX, y + 30);
      }
      y += 52;
    }

    drawTableHeaderBar();

    const items = Array.isArray(inv.items) ? inv.items : [];
    const descWrapW = isProposalOnly ? (CW - 92) : 510;
    items.forEach((item, idx) => {
      ctx.font = "bold 19px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const titleLines = wrapCanvasText(ctx, item.title || (isProposalOnly ? "Scope Deliverable" : "Consultancy Service"), descWrapW);
      ctx.font = "16.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const descLines = item.description ? wrapCanvasText(ctx, item.description, descWrapW) : [];
      const rowHeight = Math.max(54, 24 + titleLines.length * 24 + descLines.length * 21 + 12);

      if (isQuote && y + rowHeight + 24 > FOOTER_LIMIT) {
        y = createFreshPage(true);
        drawTableHeaderBar();
      }

      if (idx % 2 === 1) {
        ctx.fillStyle = "#fcfaf6";
        ctx.fillRect(M, y, CW, rowHeight);
      }

      ctx.textAlign = "center";
      ctx.fillStyle = "#766d5f";
      ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(String(idx + 1), colNumX, y + 32);

      ctx.textAlign = "left";
      let ty = y + 32;
      ctx.fillStyle = "#171410";
      ctx.font = "bold 19px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      titleLines.forEach((ln) => {
        ctx.fillText(ln, colDescX, ty);
        ty += 24;
      });
      ctx.fillStyle = "#5b5449";
      ctx.font = "16.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      descLines.forEach((ln) => {
        ctx.fillText(ln, colDescX, ty);
        ty += 21;
      });

      if (!isProposalOnly) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#5b5449";
        ctx.font = "17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(item.sac || "—", colSacX, y + 32);

        const qty = Number(item.qty) || 0;
        const rate = Number(item.rate) || 0;
        ctx.textAlign = "right";
        ctx.fillStyle = "#171410";
        ctx.font = "600 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(String(qty), colQtyX, y + 32);
        ctx.fillText(formatMoney(rate, inv.currency), colRateX, y + 32);
        ctx.font = "bold 18.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(formatMoney(qty * rate, inv.currency), colAmtX, y + 32);
      }

      y += rowHeight;
      ctx.strokeStyle = "#ece5d8";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(M, y);
      ctx.lineTo(W - M, y);
      ctx.stroke();
    });

    // ---- BOTTOM: WORDS + BANK/UPI (LEFT) & TOTALS (RIGHT) — OMITTED FOR PROPOSAL ONLY ----
    let bottomTopY = y;
    let leftBottomY = y;
    let totalBoxH = 0;

    if (!isProposalOnly) {
      y += 28;
      if (isQuote && y + 260 > FOOTER_LIMIT) {
        y = createFreshPage(true);
      }
      bottomTopY = y;
    const leftColW = 580;
    const rightColW = 460;
    const rightColX = W - M - rightColW;

    // Words Box
    ctx.font = "17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const wordsLines = wrapCanvasText(ctx, `Amount in Words: ${numberToWords(t.grandTotal, inv.currency)}`, leftColW - 34);
    const wordsBoxH = 22 + wordsLines.length * 24;
    ctx.fillStyle = "#faf7f0";
    ctx.fillRect(M, y, leftColW, wordsBoxH);
    ctx.fillStyle = "#b5945b";
    ctx.fillRect(M, y, 5, wordsBoxH);
    ctx.textAlign = "left";
    ctx.fillStyle = "#2d2821";
    let wy = y + 28;
    wordsLines.forEach((ln) => {
      ctx.fillText(ln, M + 18, wy);
      wy += 24;
    });
    leftBottomY = y + wordsBoxH + 18;

    // Bank & UPI Card
    const bankRows = [];
    if (biz.accountName && (biz.bankName || biz.accountNumber || biz.upiId)) bankRows.push(["Account Name", biz.accountName]);
    if (biz.bankName) bankRows.push(["Bank", biz.bankName]);
    if (biz.accountNumber) bankRows.push(["Account No.", biz.accountNumber]);
    if (biz.ifsc) bankRows.push(["IFSC / SWIFT", biz.ifsc]);
    if (biz.upiId) bankRows.push(["UPI ID", biz.upiId]);

    if (bankRows.length) {
      const bankH = 44 + bankRows.length * 28 + 12;
      drawRoundedRect(ctx, M, leftBottomY, leftColW, bankH, 12);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#e7decb";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("BANK & UPI PAYMENT DETAILS", M + 18, leftBottomY + 28);

      let by = leftBottomY + 56;
      bankRows.forEach(([k, v]) => {
        ctx.textAlign = "left";
        ctx.fillStyle = "#766d5f";
        ctx.font = "600 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(k, M + 18, by);
        ctx.textAlign = "right";
        ctx.fillStyle = "#171410";
        ctx.font = "bold 17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(v, M + leftColW - 18, by);
        by += 28;
      });
      leftBottomY += bankH;
    }

    // Right Totals Table
    const totalRows = [
      { label: "Subtotal", val: formatMoney(t.subtotal, inv.currency), kind: "normal" }
    ];
    if (t.discountAmount > 0) {
      totalRows.push({
        label: inv.discountType === "PERCENT" ? `Discount (${inv.discountValue}%)` : "Discount",
        val: "-" + formatMoney(t.discountAmount, inv.currency),
        kind: "normal"
      });
    }
    if (inv.taxMode === "CGST_SGST" && t.taxRate > 0) {
      totalRows.push({ label: `CGST (${t.taxRate / 2}%)`, val: formatMoney(t.cgstAmount, inv.currency), kind: "normal" });
      totalRows.push({ label: `SGST (${t.taxRate / 2}%)`, val: formatMoney(t.sgstAmount, inv.currency), kind: "normal" });
    } else if (inv.taxMode === "IGST" && t.taxRate > 0) {
      totalRows.push({ label: `IGST (${t.taxRate}%)`, val: formatMoney(t.igstAmount, inv.currency), kind: "normal" });
    } else if (inv.taxMode === "CUSTOM" && t.taxRate > 0) {
      totalRows.push({ label: `Tax (${t.taxRate}%)`, val: formatMoney(t.taxAmount, inv.currency), kind: "normal" });
    }
    totalRows.push({ label: "Grand Total", val: formatMoney(t.grandTotal, inv.currency), kind: "grand" });
    if (t.amountPaid > 0) {
      totalRows.push({ label: "Advance / Paid", val: "-" + formatMoney(t.amountPaid, inv.currency), kind: "normal" });
      totalRows.push({ label: "Balance Due", val: formatMoney(t.balanceDue, inv.currency), kind: "balance" });
    }

    let ry = bottomTopY;
    totalBoxH = totalRows.reduce((sum, r) => sum + (r.kind === "grand" ? 54 : 42), 0);
    ctx.save();
    drawRoundedRect(ctx, rightColX, ry, rightColW, totalBoxH, 12);
    ctx.clip();

    totalRows.forEach((r) => {
      const rh = r.kind === "grand" ? 54 : 42;
      if (r.kind === "grand") {
        ctx.fillStyle = "#171511";
        ctx.fillRect(rightColX, ry, rightColW, rh);
        ctx.fillStyle = "#ead5b0";
        ctx.font = "bold 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      } else if (r.kind === "balance") {
        ctx.fillStyle = "#faf6ed";
        ctx.fillRect(rightColX, ry, rightColW, rh);
        ctx.fillStyle = "#7a5b26";
        ctx.font = "bold 19px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      } else {
        ctx.fillStyle = isBond ? "rgba(253, 250, 241, 0.92)" : "#ffffff";
        ctx.fillRect(rightColX, ry, rightColW, rh);
        ctx.fillStyle = "#4e473e";
        ctx.font = "600 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      }
      ctx.textAlign = "left";
      ctx.fillText(r.label, rightColX + 20, ry + (r.kind === "grand" ? 34 : 27));
      ctx.textAlign = "right";
      if (r.kind === "normal") {
        ctx.fillStyle = "#171410";
        ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      } else if (r.kind === "grand") {
        ctx.fillStyle = "#f9eed9";
      }
      ctx.fillText(r.val, rightColX + rightColW - 20, ry + (r.kind === "grand" ? 34 : 27));

      ry += rh;
      if (r.kind === "normal") {
        ctx.strokeStyle = "#f0eadf";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rightColX, ry);
        ctx.lineTo(rightColX + rightColW, ry);
        ctx.stroke();
      }
    });
    ctx.restore();
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, rightColX, bottomTopY, rightColW, totalBoxH, 12);
    ctx.stroke();
    } // end if (!isProposalOnly)

    if (!isQuote) {
      // ---- STANDARD INVOICE FOOTER: NOTES, TERMS & MILA SIGNATURE ----
      const footerY = Math.max(leftBottomY, bottomTopY + totalBoxH) + 28;
      const clampedFooterY = Math.min(footerY, isBond ? (H - 336) : (H - 300));
      ctx.strokeStyle = "#d9c7a4";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(M, clampedFooterY);
      ctx.lineTo(W - M, clampedFooterY);
      ctx.stroke();

      let fy = clampedFooterY + 26;
      ctx.textAlign = "left";
      if (inv.notes) {
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText("NOTES", M, fy);
        fy += 21;
        ctx.fillStyle = "#4e473e";
        ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        wrapCanvasText(ctx, inv.notes, 690).slice(0, 3).forEach((ln) => {
          ctx.fillText(ln, M, fy);
          fy += 21;
        });
        fy += 10;
      }
      if (inv.terms) {
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText("TERMS & CONDITIONS", M, fy);
        fy += 21;
        ctx.fillStyle = "#4e473e";
        ctx.font = "15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        wrapCanvasText(ctx, inv.terms, 690).slice(0, 5).forEach((ln) => {
          ctx.fillText(ln, M, fy);
          fy += 20;
        });
      }

      const sigBaseY = Math.max(clampedFooterY + 126, Math.min(isBond ? (H - 160) : (H - 125), fy - 12));
      if (sigImg) {
        const maxSigW = 220;
        const maxSigH = 70;
        const ratio = Math.min(maxSigW / (sigImg.naturalWidth || 1), maxSigH / (sigImg.naturalHeight || 1), 1);
        const sw = (sigImg.naturalWidth || 160) * ratio;
        const sh = (sigImg.naturalHeight || 60) * ratio;
        ctx.drawImage(sigImg, W - M - sw, sigBaseY - sh - 12, sw, sh);
      }
      ctx.strokeStyle = "#b5a892";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(W - M - 260, sigBaseY);
      ctx.lineTo(W - M, sigBaseY);
      ctx.stroke();

      ctx.textAlign = "right";
      ctx.fillStyle = "#171410";
      ctx.font = "bold 17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(biz.signatoryName || "Authorized Signatory", W - M, sigBaseY + 24);
      ctx.fillStyle = "#6e6558";
      ctx.font = "15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(biz.signatoryRole || biz.name || "", W - M, sigBaseY + 45);
    } else {
      // =========================================================================
      // PROPOSAL & QUOTATION ORDER:
      // 1. WORK & QUOTATION (Already rendered above, plus Notes right below totals)
      // 2. TERMS & CONDITIONS (Full editable clauses flowing cleanly across A4 pages)
      // 3. ACCEPTANCE & CONFIRMATION (At the very last, with MILA Signatory & Seal)
      // =========================================================================
      y = isProposalOnly ? (y + 20) : (Math.max(leftBottomY, bottomTopY + totalBoxH) + 24);

      // Notes directly under Work & Quotation / Scope of Work
      if (inv.notes && String(inv.notes).trim()) {
        ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        const noteLines = wrapCanvasText(ctx, String(inv.notes).trim(), CW - 28);
        const noteBlockH = 38 + noteLines.length * 22;
        if (y + noteBlockH > FOOTER_LIMIT) {
          y = createFreshPage(true);
        }
        ctx.textAlign = "left";
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText("PROJECT NOTES", M, y + 16);
        y += 38;
        ctx.fillStyle = "#4e473e";
        ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        noteLines.forEach((ln) => {
          ctx.fillText(ln, M, y);
          y += 22;
        });
        y += 14;
      }

      // ---- SECTION 2: TERMS & CONDITIONS / KEY DELIVERABLES & ENGAGEMENT NOTES ----
      const quoteClauses = getEffectiveQuoteClauses(inv).filter((c) => (c.title || c.body || "").trim());
      if (quoteClauses.length) {
        if (y + 150 > FOOTER_LIMIT) {
          y = createFreshPage(true);
        }
        ctx.strokeStyle = "#dfd2b9";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(M, y);
        ctx.lineTo(W - M, y);
        ctx.stroke();

        y += 34;
        ctx.textAlign = "left";
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 22px Georgia, serif";
        ctx.fillText(isProposalOnly ? "KEY DELIVERABLES & ENGAGEMENT NOTES" : "TERMS & CONDITIONS", M, y);

        ctx.textAlign = "right";
        ctx.fillStyle = "#766d5f";
        ctx.font = "600 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(isProposalOnly ? "Deliverables, Methodology & Next Steps" : "Payment Terms & Engagement Conditions", W - M, y - 2);

        y += 16;
        ctx.strokeStyle = "#f0eadf";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(M, y);
        ctx.lineTo(W - M, y);
        ctx.stroke();
        y += 20;

        quoteClauses.forEach((cl, idx) => {
          const headingText = `${idx + 1}. ${(cl.title || "Clause").trim()}`;
          ctx.font = "bold 18px Georgia, serif";
          const headLines = wrapCanvasText(ctx, headingText, CW - 26);
          ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          const bodyLines = (cl.body || "").trim() ? wrapCanvasText(ctx, String(cl.body).trim(), CW - 26) : [];
          const clauseH = headLines.length * 23 + bodyLines.length * 22 + 22;

          if (y + clauseH > FOOTER_LIMIT) {
            y = createFreshPage(true);
            ctx.textAlign = "left";
            ctx.fillStyle = "#8f6f39";
            ctx.font = "bold 17px Georgia, serif";
            ctx.fillText(isProposalOnly ? "KEY DELIVERABLES & ENGAGEMENT NOTES (CONTINUED)" : "TERMS & CONDITIONS (CONTINUED)", M, y);
            y += 26;
          }

          // Gold vertical stripe beside each clause
          ctx.fillStyle = "#c9ac78";
          ctx.fillRect(M, y - 14, 4, Math.max(24, clauseH - 12));

          ctx.textAlign = "left";
          ctx.fillStyle = "#171410";
          ctx.font = "bold 18px Georgia, serif";
          headLines.forEach((hl) => {
            ctx.fillText(hl, M + 18, y);
            y += 23;
          });

          ctx.fillStyle = "#413b33";
          ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          bodyLines.forEach((bl) => {
            ctx.fillText(bl, M + 18, y);
            y += 22;
          });

          y += 14;
        });
      }

      // ---- SECTION 3 (VERY LAST): MILA SIGNATORY & ACCEPTANCE & CONFIRMATION ----
      const milaSigBlockH = 104;
      const acceptBoxH = 232;
      const totalClosingH = milaSigBlockH + acceptBoxH + 26;
      if (y + totalClosingH > FOOTER_LIMIT) {
        y = createFreshPage(true);
      } else {
        y += 12;
      }

      // MILA Issued By / Authorized Signatory bar right above Acceptance & Confirmation
      const sigLineY = y + 54;
      ctx.textAlign = "left";
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("FOR & ON BEHALF OF", M, y + 20);
      ctx.fillStyle = "#171410";
      ctx.font = "bold 19px Georgia, serif";
      ctx.fillText(biz.name || "MILA Hospitality Consultant", M, y + 48);
      ctx.fillStyle = "#6e6558";
      ctx.font = "15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText([biz.phone, biz.email].filter(Boolean).join("  |  "), M, y + 72);

      if (sigImg) {
        const maxSigW = 210;
        const maxSigH = 62;
        const ratio = Math.min(maxSigW / (sigImg.naturalWidth || 1), maxSigH / (sigImg.naturalHeight || 1), 1);
        const sw = (sigImg.naturalWidth || 150) * ratio;
        const sh = (sigImg.naturalHeight || 55) * ratio;
        ctx.drawImage(sigImg, W - M - sw, sigLineY - sh - 8, sw, sh);
      }
      ctx.strokeStyle = "#b5a892";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(W - M - 270, sigLineY);
      ctx.lineTo(W - M, sigLineY);
      ctx.stroke();

      ctx.textAlign = "right";
      ctx.fillStyle = "#171410";
      ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(biz.signatoryName || "Authorized Signatory", W - M, sigLineY + 23);
      ctx.fillStyle = "#6e6558";
      ctx.font = "15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(biz.signatoryRole || biz.name || "", W - M, sigLineY + 43);

      // ACCEPTANCE & CONFIRMATION CARD — VERY LAST BLOCK ON THE DOCUMENT
      const accY = y + milaSigBlockH + 10;
      drawRoundedRect(ctx, M, accY, CW, acceptBoxH, 12);
      ctx.fillStyle = "#faf7f0";
      ctx.fill();
      ctx.strokeStyle = "#d9c9a9";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Gold left accent stripe
      ctx.fillStyle = "#b5945b";
      ctx.fillRect(M, accY + 14, 5, acceptBoxH - 28);

      // Header
      ctx.textAlign = "left";
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 17.5px Georgia, serif";
      ctx.fillText("ACCEPTANCE & CONFIRMATION", M + 22, accY + 32);

      // Confirmation statement
      ctx.fillStyle = "#413b33";
      ctx.font = "italic 15.5px Georgia, serif";
      const accStatement = (inv.acceptanceNote || (isProposalOnly ? DEFAULT_PROPOSAL_ONLY_ACCEPTANCE_NOTE : DEFAULT_ACCEPTANCE_NOTE)).trim();
      const accLines = wrapCanvasText(ctx, accStatement, CW - 44).slice(0, 2);
      let ay = accY + 56;
      accLines.forEach((ln) => {
        ctx.fillText(ln, M + 22, ay);
        ay += 21;
      });

      // Left side: Client Name, Designation, Signature, Date
      const fieldStartX = M + 22;
      const col1W = 350;
      const col2X = fieldStartX + col1W + 28;
      const col2W = 340;
      const row1Y = accY + 130;
      const row2Y = accY + 194;

      function drawAcceptField(x, lineY, width, label, value) {
        if (value && String(value).trim()) {
          ctx.fillStyle = "#171410";
          ctx.font = "bold 16.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          ctx.fillText(String(value).trim(), x + 4, lineY - 8);
        }
        ctx.strokeStyle = "#b5a892";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, lineY);
        ctx.lineTo(x + width, lineY);
        ctx.stroke();
        ctx.fillStyle = "#766d5f";
        ctx.font = "bold 13.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(label, x, lineY + 19);
      }

      drawAcceptField(fieldStartX, row1Y, col1W, "CLIENT NAME / AUTHORIZED PERSON", inv.acceptName || "");
      drawAcceptField(col2X, row1Y, col2W, "DESIGNATION", inv.acceptDesignation || "");
      drawAcceptField(fieldStartX, row2Y, col1W, "SIGNATURE", "");
      drawAcceptField(col2X, row2Y, col2W, "DATE", inv.acceptDate ? formatDisplayDate(inv.acceptDate) : "");

      // Right side: Company Seal / Stamp dashed box
      const sealW = 264;
      const sealH = 122;
      const sealX = W - M - sealW - 20;
      const sealY = accY + 88;
      ctx.save();
      ctx.setLineDash([7, 5]);
      drawRoundedRect(ctx, sealX, sealY, sealW, sealH, 10);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#c9ac78";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = "center";
      ctx.fillStyle = "#9d8d74";
      ctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("COMPANY SEAL / STAMP", sealX + sealW / 2, sealY + sealH / 2 + 5);
    }

    // Bottom Colophon Bar on EVERY page (neatly inside Bond Paper frame when isBond)
    const totalPages = canvases.length;
    const colophonText = [biz.name, biz.email, biz.phone, biz.website].filter(Boolean).join("   •   ");
    canvases.forEach((pgCanvas, idx) => {
      const pctx = pgCanvas.getContext("2d");
      if (isBond) {
        const barX = 44;
        const barW = W - 88;
        const barTop = H - 94;
        const barH = 50;
        pctx.fillStyle = "rgba(242, 232, 210, 0.72)";
        pctx.fillRect(barX, barTop, barW, barH);
        pctx.strokeStyle = "#d5c29d";
        pctx.lineWidth = 1.2;
        pctx.beginPath();
        pctx.moveTo(barX, barTop);
        pctx.lineTo(barX + barW, barTop);
        pctx.stroke();

        const textY = barTop + 31;
        pctx.fillStyle = "#685c49";
        pctx.font = "15.5px Georgia, serif";
        if (totalPages > 1) {
          pctx.textAlign = "left";
          pctx.fillText(colophonText, M, textY);
          pctx.textAlign = "right";
          pctx.fillStyle = "#8a6830";
          pctx.font = "bold 15px Georgia, serif";
          pctx.fillText(`Page ${idx + 1} of ${totalPages}`, W - M, textY);
        } else {
          pctx.textAlign = "center";
          pctx.fillText(colophonText, W / 2, textY);
        }
      } else {
        pctx.fillStyle = "#faf7f0";
        pctx.fillRect(0, H - 56, W, 56);
        pctx.strokeStyle = "#ece5d8";
        pctx.lineWidth = 1.4;
        pctx.beginPath();
        pctx.moveTo(0, H - 56);
        pctx.lineTo(W, H - 56);
        pctx.stroke();

        pctx.fillStyle = "#766d5f";
        pctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        if (totalPages > 1) {
          pctx.textAlign = "left";
          pctx.fillText(colophonText, M, H - 22);
          pctx.textAlign = "right";
          pctx.fillStyle = "#8f6f39";
          pctx.font = "bold 15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          pctx.fillText(`Page ${idx + 1} of ${totalPages}`, W - M, H - 22);
        } else {
          pctx.textAlign = "center";
          pctx.fillText(colophonText, W / 2, H - 22);
        }
      }
    });

    // Encode all A4 canvases as crisp JPEGs -> real multi-page PDF 1.4 Blob
    const pdfPages = canvases.map((pgCanvas) => ({
      width: W,
      height: H,
      bytes: canvasToJpegBytes(pgCanvas)
    }));
    return buildMultiPagePdfFromJpegs(pdfPages);
  }

  function safePdfFileName(inv) {
    const num = String(inv.invoiceNumber || "MILA_Invoice").replace(/[^a-zA-Z0-9_-]+/g, "_");
    const client = String(inv.clientCompany || inv.clientName || "Client")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 28);
    return `${num}_${client || "Client"}.pdf`;
  }

  function triggerBlobDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function buildShareMessage(inv, biz) {
    const t = calculateTotals(inv);
    const isProposalOnly = isProposalOnlyDoc(inv);
    const isQuote = isQuotationDoc(inv);
    const client = inv.clientCompany || inv.clientName || "Valued Client";
    const lines = [
      `Greetings from *${biz.name}*,`,
      "",
      isProposalOnly
        ? `Please find your tailored *${getDocLabel(inv.docType)}* (Scope of Work & Deliverables):`
        : (isQuote
            ? `Please find your tailored *${getDocLabel(inv.docType)}* proposal:`
            : `Please find your *${getDocLabel(inv.docType)}* details:`),
      `• ${isProposalOnly ? "Proposal No" : (isQuote ? "Quotation No" : "Document No")}: *${inv.invoiceNumber}*`,
      `• Client: ${client}`,
      inv.projectTitle ? `• Project: ${inv.projectTitle}` : "",
      `• Date: ${formatDisplayDate(inv.issueDate)}`,
      inv.dueDate ? `• ${isQuote ? "Valid Until" : "Due Date"}: ${formatDisplayDate(inv.dueDate)}` : "",
      !isProposalOnly ? `• ${isQuote ? "Estimated Total" : "Grand Total"}: *${formatMoney(t.grandTotal, inv.currency)}*` : "",
      !isQuote && t.amountPaid > 0 ? `• Paid / Advance: ${formatMoney(t.amountPaid, inv.currency)}` : "",
      !isQuote ? (t.balanceDue > 0 ? `• Balance Due: *${formatMoney(t.balanceDue, inv.currency)}*` : "• Status: *PAID IN FULL*") : `• Status: *${getStatusLabel(inv).toUpperCase()}*`,
      ""
    ];
    if (!isQuote && (biz.upiId || biz.accountNumber)) {
      lines.push("*Payment Details:*");
      if (biz.accountName) lines.push(`Account Name: ${biz.accountName}`);
      if (biz.bankName) lines.push(`Bank: ${biz.bankName}`);
      if (biz.accountNumber) lines.push(`A/C No: ${biz.accountNumber}`);
      if (biz.ifsc) lines.push(`IFSC: ${biz.ifsc}`);
      if (biz.upiId) lines.push(`UPI ID: ${biz.upiId}`);
      lines.push("");
    }
    if (isProposalOnly) {
      lines.push("Please review the proposed scope of work and deliverables, and let us know if you would like any adjustments.");
    } else if (isQuote) {
      lines.push("Let us know if you would like any adjustments to the scope or services.");
    }
    lines.push(`Contact: ${biz.phone || biz.email}`);
    lines.push(`— ${biz.name}`);
    return lines.filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
  }

  // =========================================================================
  // MAIN MOUNTABLE STUDIO (Works inside Admin Portal AND standalone /invoice/)
  // =========================================================================
  function createStudioController(container, options) {
    const opts = options || {};
    const mode = opts.mode === "quotation" ? "quotation" : "invoice";
    const isQuoteMode = mode === "quotation";
    const notify = typeof opts.showToast === "function" ? opts.showToast : () => {};
    const defaultLogoPath = opts.defaultLogoPath || "./icon-192.png";
    const adminClients = Array.isArray(opts.adminClients) ? opts.adminClients : [];
    const adminEnquiries = Array.isArray(opts.adminEnquiries) ? opts.adminEnquiries : [];
    const onOpenInvoice = typeof opts.onOpenInvoice === "function" ? opts.onOpenInvoice : null;

    const RECORDS_KEY = isQuoteMode ? STORAGE_KEYS.QUOTATIONS : STORAGE_KEYS.INVOICES;
    const SEQ_KEY = isQuoteMode ? STORAGE_KEYS.QUOTE_SEQ : STORAGE_KEYS.SEQ;
    const DRAFT_KEY = isQuoteMode ? STORAGE_KEYS.ACTIVE_QUOTE_DRAFT : STORAGE_KEYS.ACTIVE_DRAFT;
    const SINGULAR = isQuoteMode ? "Quotation" : "Invoice";
    const PLURAL = isQuoteMode ? "Quotations" : "Invoices";
    const DOC_LIST = isQuoteMode ? QUOTATION_DOC_TYPES : INVOICE_DOC_TYPES;
    const STATUS_LIST = isQuoteMode ? QUOTATION_STATUS_OPTIONS : STATUS_OPTIONS;

    const state = {
      view: "sheet", // "sheet" | "saved"
      cleanPreview: false,
      business: Object.assign({}, DEFAULT_BUSINESS, loadJson(STORAGE_KEYS.BUSINESS, {})),
      records: loadJson(RECORDS_KEY, []),
      clients: loadJson(STORAGE_KEYS.CLIENTS, []),
      seq: Number(loadJson(SEQ_KEY, 1)) || 1,
      searchQuery: "",
      statusFilter: "ALL",
      draft: null
    };

    function nextDocNumber(docType) {
      const prefix = (state.business.invoicePrefix || "MILA").trim().toUpperCase().replace(/[^A-Z0-9/-]/g, "") || "MILA";
      const mid = docType === "PROPOSAL_ONLY" ? "PR-" : (isQuoteMode ? "QT-" : "");
      return `${prefix}-${mid}${new Date().getFullYear()}-${String(state.seq).padStart(3, "0")}`;
    }

    function createBlankDraft(prefill) {
      const p = prefill || {};
      const issue = todayIso();
      const targetDocType = p.docType || (isQuoteMode ? "PROPOSAL_QUOTE" : "TAX_INVOICE");
      const isPropOnly = targetDocType === "PROPOSAL_ONLY";
      return {
        id: null,
        recordKind: mode,
        docType: targetDocType,
        invoiceNumber: nextDocNumber(targetDocType),
        status: "DRAFT",
        issueDate: issue,
        dueDate: addDaysIso(issue, isQuoteMode ? 15 : 7),
        currency: state.business.defaultCurrency || "INR",
        clientCompany: p.clientCompany || "",
        clientName: p.clientName || "",
        clientPhone: p.clientPhone || "",
        clientEmail: p.clientEmail || "",
        clientGstin: p.clientGstin || "",
        clientAddress: p.clientAddress || "",
        projectTitle: p.projectTitle || "",
        items: isPropOnly
          ? [
              {
                id: uid(),
                title: "Phase 1: Discovery, Concept & Strategic Planning",
                description: "• Brand & hospitality positioning audit\n• Spatial workflow & guest experience planning\n• Concept blueprint & milestone roadmap",
                sac: "",
                qty: 1,
                rate: 0
              },
              {
                id: uid(),
                title: "Phase 2: Execution Scope & Key Deliverables",
                description: "• Departmental SOP manuals & operational checklists\n• Menu / beverage architecture & quality standards\n• Team onboarding, training & pre-launch readiness",
                sac: "",
                qty: 1,
                rate: 0
              }
            ]
          : [
              {
                id: uid(),
                title: "Pre-Opening Hospitality Consultancy",
                description: "End-to-end hotel / restaurant advisory, concept planning & operational guidance.",
                sac: "998311",
                qty: 1,
                rate: 0
              }
            ],
        discountType: "FLAT",
        discountValue: 0,
        taxMode: state.business.defaultTaxMode || "NONE",
        taxRate: Number(state.business.defaultTaxRate) || 18,
        amountPaid: 0,
        notes: isPropOnly
          ? "This proposal outlines MILA Hospitality Consultant's recommended Scope of Work and Key Deliverables tailored to your property."
          : (isQuoteMode
              ? "We look forward to crafting a bespoke hospitality solution tailored to your vision."
              : "Thank you for partnering with MILA Hospitality Consultant."),
        terms: isQuoteMode
          ? (state.business.defaultQuotationTerms || DEFAULT_QUOTATION_TERMS)
          : (state.business.defaultTerms || DEFAULT_BUSINESS.defaultTerms),
        termsClauses: isPropOnly
          ? cloneDefaultProposalOnlyClauses()
          : (isQuoteMode ? cloneDefaultQuoteClauses() : undefined),
        acceptanceNote: isPropOnly ? DEFAULT_PROPOSAL_ONLY_ACCEPTANCE_NOTE : DEFAULT_ACCEPTANCE_NOTE,
        summaryTitle: isPropOnly ? "Scope & Deliverables" : "",
        tableHeaderTitle: isPropOnly ? "Scope of Work & Deliverables" : "",
        acceptName: "",
        acceptDesignation: "",
        acceptDate: ""
      };
    }

    function logoSrc() {
      return state.business.logoDataUrl || defaultLogoPath;
    }

    function persistDraft() {
      if (state.draft) saveJson(DRAFT_KEY, state.draft);
    }

    function persistBusiness() {
      saveJson(STORAGE_KEYS.BUSINESS, state.business);
    }

    function upsertLocalClient(inv) {
      const keyName = (inv.clientCompany || inv.clientName || "").trim();
      if (!keyName) return;
      const lower = keyName.toLowerCase();
      const idx = state.clients.findIndex((c) => (c.company || c.name || "").trim().toLowerCase() === lower);
      const rec = {
        id: idx >= 0 ? state.clients[idx].id : uid(),
        company: (inv.clientCompany || "").trim(),
        name: (inv.clientName || "").trim(),
        phone: (inv.clientPhone || "").trim(),
        email: (inv.clientEmail || "").trim(),
        gstin: (inv.clientGstin || "").trim(),
        address: (inv.clientAddress || "").trim(),
        updatedAt: new Date().toISOString()
      };
      if (idx >= 0) state.clients[idx] = rec;
      else state.clients.unshift(rec);
      saveJson(STORAGE_KEYS.CLIENTS, state.clients);
    }

    // Combine saved invoice clients + live Admin Portal clients & enquiries for 1-tap autofill
    function getCombinedClientChoices() {
      const list = [];
      const seen = new Set();
      function addChoice(sourceLabel, obj) {
        const label = (obj.company || obj.name || "").trim();
        if (!label) return;
        const k = label.toLowerCase();
        if (seen.has(k)) return;
        seen.add(k);
        list.push(Object.assign({ choiceId: "c_" + list.length, label: `${label} (${sourceLabel})` }, obj));
      }
      state.clients.forEach((c) => addChoice("Saved", c));
      adminEnquiries.forEach((e) => addChoice("Enquiry", {
        company: e.company_name || e.business_name || "",
        name: e.contact_name || e.full_name || "",
        phone: e.phone || e.mobile || "",
        email: e.email || "",
        project: e.service_interest || e.subject || ""
      }));
      adminClients.forEach((c) => addChoice("Client", {
        company: c.company_name || c.business_name || c.property_name || "",
        name: c.contact_name || c.full_name || "",
        phone: c.phone || c.mobile || "",
        email: c.email || "",
        address: c.city || c.location || ""
      }));
      return list;
    }

    function saveCurrentRecord(silent) {
      const d = state.draft;
      if (!d) return null;
      if (!(d.clientCompany || d.clientName).trim()) {
        if (!silent) notify(`Enter the Client or Hotel Name in '${isQuoteMode ? "Prepared For" : "Billed To"}' before saving.`);
        return null;
      }
      d.recordKind = mode;
      if (!String(d.invoiceNumber || "").trim()) d.invoiceNumber = nextDocNumber(d.docType);

      if (!isQuoteMode) {
        const t = calculateTotals(d);
        if (t.grandTotal > 0 && t.balanceDue <= 0.009 && d.status !== "PAID") d.status = "PAID";
        else if (t.amountPaid > 0 && t.balanceDue > 0.009 && d.status === "DRAFT") d.status = "PARTIAL";
      }

      const now = new Date().toISOString();
      let saved;
      if (d.id) {
        const idx = state.records.findIndex((x) => x.id === d.id);
        saved = Object.assign({}, JSON.parse(JSON.stringify(d)), { updatedAt: now });
        if (idx >= 0) state.records[idx] = saved;
        else state.records.unshift(saved);
      } else {
        d.id = uid();
        saved = Object.assign({}, JSON.parse(JSON.stringify(d)), { createdAt: now, updatedAt: now });
        state.records.unshift(saved);
        state.seq += 1;
        saveJson(SEQ_KEY, state.seq);
      }

      saveJson(RECORDS_KEY, state.records);
      persistDraft();
      upsertLocalClient(saved);
      if (!silent) notify(`Saved ${saved.invoiceNumber}! You can edit, delete, download, or share anytime.`);
      return saved;
    }

    function deleteRecordById(recId, recNum) {
      if (!window.confirm(`Delete ${SINGULAR} ${recNum || ""}? This cannot be undone.`)) return false;
      state.records = state.records.filter((x) => x.id !== recId);
      saveJson(RECORDS_KEY, state.records);
      if (state.draft && state.draft.id === recId) {
        state.draft = createBlankDraft();
        persistDraft();
      }
      notify(`${SINGULAR} deleted.`);
      render();
      return true;
    }

    function convertQuotationToInvoice(quoteRec) {
      const invSeq = Number(loadJson(STORAGE_KEYS.SEQ, 1)) || 1;
      const prefix = (state.business.invoicePrefix || "MILA").trim().toUpperCase().replace(/[^A-Z0-9/-]/g, "") || "MILA";
      const invNumber = `${prefix}-${new Date().getFullYear()}-${String(invSeq).padStart(3, "0")}`;
      const issue = todayIso();
      const converted = JSON.parse(JSON.stringify(quoteRec));
      converted.id = null;
      converted.recordKind = "invoice";
      converted.docType = "TAX_INVOICE";
      converted.invoiceNumber = invNumber;
      converted.status = "DRAFT";
      converted.issueDate = issue;
      converted.dueDate = addDaysIso(issue, 7);
      converted.amountPaid = 0;
      converted.notes = `Converted from Quotation ${quoteRec.invoiceNumber}. Thank you for partnering with MILA Hospitality Consultant.`;
      converted.terms = state.business.defaultTerms || DEFAULT_BUSINESS.defaultTerms;
      saveJson(STORAGE_KEYS.ACTIVE_DRAFT, converted);
      notify(`Converted ${quoteRec.invoiceNumber} to Invoice ${invNumber}!`);
      if (onOpenInvoice) onOpenInvoice();
    }

    async function downloadPdf(inv) {
      try {
        notify(`Generating ${SINGULAR} A4 PDF...`);
        if (inv === state.draft && (inv.clientCompany || inv.clientName).trim()) {
          saveCurrentRecord(true);
        }
        const blob = await generateInvoicePdfBlob(inv, state.business, defaultLogoPath);
        const fileName = safePdfFileName(inv);
        triggerBlobDownload(blob, fileName);
        notify(`Downloaded ${fileName}`);
      } catch (err) {
        notify("PDF download failed: " + (err && err.message ? err.message : "try again"));
      }
    }

    async function sharePdfWithClient(inv) {
      try {
        notify(`Preparing ${SINGULAR} PDF to share...`);
        if (inv === state.draft && (inv.clientCompany || inv.clientName).trim()) {
          saveCurrentRecord(true);
        }
        const blob = await generateInvoicePdfBlob(inv, state.business, defaultLogoPath);
        const fileName = safePdfFileName(inv);
        const file = new File([blob], fileName, { type: "application/pdf" });
        const summary = buildShareMessage(inv, state.business).replace(/\*/g, "");

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${getDocLabel(inv.docType)} ${inv.invoiceNumber}`,
            text: summary
          });
          notify(`${SINGULAR} PDF shared!`);
          return;
        }
        // Fallback: download the PDF AND open WhatsApp with the billing summary
        triggerBlobDownload(blob, fileName);
        shareWhatsApp(inv);
        notify(`PDF downloaded (${fileName}) & WhatsApp opened — attach the PDF!`);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        shareWhatsApp(inv);
      }
    }

    function shareWhatsApp(inv) {
      const msg = buildShareMessage(inv, state.business);
      const digits = String(inv.clientPhone || "").replace(/\D/g, "");
      const phone = digits.length === 10 ? "91" + digits : (digits.length > 10 ? digits : "");
      const url = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(url, "_blank", "noopener,noreferrer");
    }

    function shareEmail(inv) {
      const subject = `${getDocLabel(inv.docType)} ${inv.invoiceNumber} — ${state.business.name}`;
      const body = buildShareMessage(inv, state.business).replace(/\*/g, "");
      window.location.href = `mailto:${encodeURIComponent((inv.clientEmail || "").trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    function render() {
      clearNode(container);
      const wrap = el("div", { className: "mila-inv-root" });

      const activeIsProposalOnly = isProposalOnlyDoc(state.draft);
      const activeDocWord = activeIsProposalOnly ? "Proposal" : SINGULAR;

      // Studio Top Controls Bar
      const topBar = el("div", { className: "mila-inv-bar" }, [
        el("div", { className: "mila-inv-bar-top" }, [
          el("div", {}, [
            el("div", { className: "mila-inv-kicker", text: isQuoteMode ? "MILA Hospitality Proposals" : "MILA Hospitality Billing" }),
            el("h2", { className: "serif mila-inv-heading", text: isQuoteMode ? "Client Quotation PDF Studio" : "Client Invoice PDF Studio" })
          ]),
          el("div", { className: "mila-inv-tabs" }, [
            el("button", {
              type: "button",
              className: "mila-inv-tab" + (state.view === "sheet" ? " active" : ""),
              text: "Editable PDF",
              onClick: () => { state.view = "sheet"; render(); }
            }),
            el("button", {
              type: "button",
              className: "mila-inv-tab" + (state.view === "saved" ? " active" : ""),
              text: `Saved (${state.records.length})`,
              onClick: () => { state.view = "saved"; render(); }
            })
          ])
        ]),
        state.view === "sheet"
          ? el("div", { className: "mila-inv-actions" }, [
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-emerald",
                text: `Save ${activeDocWord}`,
                onClick: () => {
                  const saved = saveCurrentRecord(false);
                  if (saved) render();
                }
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-gold",
                text: "Download PDF",
                onClick: () => downloadPdf(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-wa",
                text: "Share PDF to Client",
                onClick: () => sharePdfWithClient(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline" + (state.business.paperStyle !== "classic" ? " is-on" : ""),
                text: state.business.paperStyle !== "classic" ? "Paper: Bond Paper" : "Paper: Plain White",
                onClick: () => {
                  state.business.paperStyle = state.business.paperStyle !== "classic" ? "classic" : "bond";
                  persistBusiness();
                  render();
                  notify(state.business.paperStyle !== "classic" ? "Switched to Executive Bond Paper design" : "Switched to Plain White paper");
                }
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline" + (state.cleanPreview ? " is-on" : ""),
                text: state.cleanPreview ? "Edit Mode" : "Clean PDF View",
                onClick: () => { state.cleanPreview = !state.cleanPreview; render(); }
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline",
                text: "WhatsApp Text",
                onClick: () => shareWhatsApp(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline",
                text: "Email",
                onClick: () => shareEmail(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline" + (isQuoteMode && !activeIsProposalOnly ? " is-on" : ""),
                text: `+ New ${SINGULAR}`,
                onClick: () => {
                  state.draft = createBlankDraft();
                  persistDraft();
                  state.cleanPreview = false;
                  render();
                  notify(`Started new ${SINGULAR.toLowerCase()} ${state.draft.invoiceNumber}`);
                }
              }),
              isQuoteMode
                ? el("button", {
                    type: "button",
                    className: "mila-inv-btn mila-inv-btn-outline" + (activeIsProposalOnly ? " is-on" : ""),
                    text: "+ Only Proposal",
                    onClick: () => {
                      const issue = KATHE_COFFEE_PROPOSAL_TEMPLATE.issueDate || todayIso();
                      const fresh = createBlankDraft({ docType: "PROPOSAL_ONLY" });
                      fresh.issueDate = issue;
                      fresh.dueDate = addDaysIso(issue, 15);
                      fresh.clientCompany = KATHE_COFFEE_PROPOSAL_TEMPLATE.clientCompany;
                      fresh.clientName = KATHE_COFFEE_PROPOSAL_TEMPLATE.clientName || "";
                      fresh.clientAddress = KATHE_COFFEE_PROPOSAL_TEMPLATE.clientAddress;
                      fresh.projectTitle = KATHE_COFFEE_PROPOSAL_TEMPLATE.projectTitle;
                      fresh.notes = KATHE_COFFEE_PROPOSAL_TEMPLATE.notes;
                      fresh.acceptanceNote = KATHE_COFFEE_PROPOSAL_TEMPLATE.acceptanceNote;
                      fresh.items = KATHE_COFFEE_PROPOSAL_TEMPLATE.items.map((it) => Object.assign({ id: uid() }, it));
                      fresh.termsClauses = KATHE_COFFEE_PROPOSAL_TEMPLATE.termsClauses.map((cl) => ({
                        id: uid(),
                        title: cl.title,
                        body: cl.body
                      }));
                      state.draft = fresh;
                      persistDraft();
                      state.cleanPreview = false;
                      render();
                      notify(`Opened Only Proposal ${state.draft.invoiceNumber} with Kathe Specialty Coffee Scope & Deliverables (No Pricing)!`);
                    }
                  })
                : null,
              state.draft && state.draft.id
                ? el("button", {
                    type: "button",
                    className: "mila-inv-btn mila-inv-btn-danger",
                    text: `Delete ${activeDocWord}`,
                    onClick: () => deleteRecordById(state.draft.id, state.draft.invoiceNumber)
                  })
                : null
            ])
          : null
      ]);

      wrap.appendChild(topBar);

      if (state.view === "sheet") renderSheet(wrap);
      else renderSavedList(wrap);

      container.appendChild(wrap);
    }

    function renderSheet(wrap) {
      if (!state.draft) state.draft = createBlankDraft();
      const d = state.draft;
      const b = state.business;
      const isBondPaper = b.paperStyle !== "classic";
      const isProposalOnly = isProposalOnlyDoc(d);

      function loadQuotationTemplate(templateObj, label) {
        const keepProposalOnly = isProposalOnlyDoc(d);
        d.docType = keepProposalOnly ? "PROPOSAL_ONLY" : templateObj.docType;
        d.projectTitle = templateObj.projectTitle;
        d.notes = templateObj.notes;
        d.items = templateObj.items.map((it) =>
          Object.assign({ id: uid() }, it, keepProposalOnly ? { rate: 0 } : {})
        );
        const sourceClauses = keepProposalOnly
          ? templateObj.termsClauses.filter((cl) => !/commercial\s*terms/i.test(String(cl.title || "")))
          : templateObj.termsClauses;
        d.termsClauses = (sourceClauses.length ? sourceClauses : cloneDefaultProposalOnlyClauses()).map((cl) => ({
          id: uid(),
          title: cl.title,
          body: cl.body
        }));
        persistDraft();
        render();
        notify(
          keepProposalOnly
            ? `Loaded ${label} Scope & Deliverables into Only Proposal (No Pricing)!`
            : `Loaded ${label}! Edit, add, or remove any section freely.`
        );
      }

      function loadCompleteBarPreOpeningTemplate() {
        loadQuotationTemplate(COMPLETE_BAR_PREOPENING_TEMPLATE, "Complete Bar Pre-Opening Consultancy Quotation");
      }

      function loadRestaurantCafeTemplate() {
        loadQuotationTemplate(RESTAURANT_CAFE_DEVELOPMENT_TEMPLATE, "Restaurant & Café Development Consultancy Quotation");
      }

      function loadBarBeverageTemplate() {
        loadQuotationTemplate(BAR_BEVERAGE_CONSULTANCY_TEMPLATE, "Bar & Beverage Consultancy Quotation");
      }

      function loadHospitalityTrainingTemplate() {
        loadQuotationTemplate(HOSPITALITY_TRAINING_TEMPLATE, "Hospitality Training & Staff Development Quotation");
      }

      function loadOperationsManagementTemplate() {
        loadQuotationTemplate(OPERATIONS_MANAGEMENT_TEMPLATE, "Hospitality Operations Management Quotation");
      }

      function loadRecruitmentTalentTemplate() {
        loadQuotationTemplate(RECRUITMENT_TALENT_TEMPLATE, "Recruitment & Talent Acquisition Services Quotation");
      }

      function loadKatheCoffeeProposalTemplate() {
        d.docType = "PROPOSAL_ONLY";
        if (!d.id) {
          d.invoiceNumber = nextDocNumber("PROPOSAL_ONLY");
        }
        d.issueDate = KATHE_COFFEE_PROPOSAL_TEMPLATE.issueDate || todayIso();
        d.dueDate = addDaysIso(d.issueDate, 15);
        d.clientCompany = KATHE_COFFEE_PROPOSAL_TEMPLATE.clientCompany;
        d.clientName = KATHE_COFFEE_PROPOSAL_TEMPLATE.clientName || "";
        d.clientAddress = KATHE_COFFEE_PROPOSAL_TEMPLATE.clientAddress;
        d.projectTitle = KATHE_COFFEE_PROPOSAL_TEMPLATE.projectTitle;
        d.notes = KATHE_COFFEE_PROPOSAL_TEMPLATE.notes;
        d.acceptanceNote = KATHE_COFFEE_PROPOSAL_TEMPLATE.acceptanceNote;
        d.items = KATHE_COFFEE_PROPOSAL_TEMPLATE.items.map((it) => Object.assign({ id: uid() }, it));
        d.termsClauses = KATHE_COFFEE_PROPOSAL_TEMPLATE.termsClauses.map((cl) => ({
          id: uid(),
          title: cl.title,
          body: cl.body
        }));
        persistDraft();
        render();
        notify("Loaded Kathe Specialty Coffee 12-Week Proposal (Only Proposal — No Pricing)! Ready to edit, save or download PDF.");
      }

      if (!state.cleanPreview) {
        wrap.appendChild(
          el("div", { className: "mila-inv-hint" }, [
            el("span", {
              text: isProposalOnly
                ? "Only Proposal Mode (No Pricing) — includes MILA Address, Client Details, Scope of Work & Deliverables. Tap anywhere to edit, Save, Download PDF, or Share!"
                : (isQuoteMode
                    ? "Executive Bond Paper Sheet — tap anywhere to edit Work & Quotation, Terms & Conditions, or Acceptance & Confirmation. Save, Edit, Delete, Download PDF, or Share directly!"
                    : "Executive Bond Paper Invoice — tap anywhere to edit text, logo, client, rates, GST, bank/UPI, or signature. Save, Download PDF, or Share directly to WhatsApp!")
            }),
            el("div", { style: "display:flex;align-items:center;gap:8px;flex-wrap:wrap;" }, [
              isProposalOnly
                ? el("button", {
                    type: "button",
                    className: "mila-inv-btn mila-inv-btn-outline",
                    style: "padding:4px 10px;font-size:11.5px;",
                    text: "Blank Only Proposal",
                    onClick: () => {
                      state.draft = createBlankDraft({ docType: "PROPOSAL_ONLY" });
                      persistDraft();
                      state.cleanPreview = false;
                      render();
                      notify(`Started blank Only Proposal ${state.draft.invoiceNumber}`);
                    }
                  })
                : null,
              el("strong", { text: d.id ? `Editing: ${d.invoiceNumber}` : (isProposalOnly ? "Proposal Draft (No Pricing)" : "Auto-Saved Draft") })
            ])
          ])
        );
        if (isQuoteMode) {
          wrap.appendChild(
            el("div", {
              className: "mila-inv-hint",
              style: "margin-top:8px;border:1px solid rgba(212,175,122,0.55);background:rgba(212,175,122,0.08);flex-wrap:wrap;gap:8px;"
            }, [
              el("span", {
                style: "font-weight:700;color:#d6bd96;",
                text: "FULL CONSULTANCY QUOTATION TEMPLATES:"
              }),
              el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;" }, [
                el("button", {
                  type: "button",
                  className: "mila-inv-btn mila-inv-btn-emerald",
                  text: "★ Kathe Specialty Coffee — 12-Week Proposal (Only Proposal)",
                  onClick: loadKatheCoffeeProposalTemplate
                }),
                el("button", {
                  type: "button",
                  className: "btn btn-gold btn-sm",
                  text: "Pre-Opening: Complete Bar Consultancy (11 Sections)",
                  onClick: loadCompleteBarPreOpeningTemplate
                }),
                el("button", {
                  type: "button",
                  className: "btn btn-gold btn-sm",
                  text: "Restaurant & Café Development (13 Sections)",
                  onClick: loadRestaurantCafeTemplate
                }),
                el("button", {
                  type: "button",
                  className: "btn btn-gold btn-sm",
                  text: "Bar & Beverage Consultancy (14 Sections)",
                  onClick: loadBarBeverageTemplate
                }),
                el("button", {
                  type: "button",
                  className: "btn btn-gold btn-sm",
                  text: "Hospitality Training & Staff Dev (13 Sections)",
                  onClick: loadHospitalityTrainingTemplate
                }),
                el("button", {
                  type: "button",
                  className: "btn btn-gold btn-sm",
                  text: "Operations Management (10 Sections)",
                  onClick: loadOperationsManagementTemplate
                }),
                el("button", {
                  type: "button",
                  className: "btn btn-gold btn-sm",
                  text: "Recruitment & Talent Acquisition (7 Sections)",
                  onClick: loadRecruitmentTalentTemplate
                }),
                typeof opts.onOpenProposal === "function"
                  ? el("button", {
                      type: "button",
                      className: "mila-inv-btn mila-inv-btn-emerald",
                      text: "Owner Service Selection Proposal (No-Price Checklist PDF) →",
                      onClick: () => opts.onOpenProposal()
                    })
                  : null
              ])
            ])
          );
        }
      }

      const paper = el("article", {
        className: "mila-pdf-paper" + (isBondPaper ? " paper-bond" : "") + (state.cleanPreview ? " preview-clean" : "")
      });
      if (!isBondPaper) {
        paper.appendChild(el("div", { className: "mila-pdf-ribbon" }));
      } else {
        paper.appendChild(
          el("div", { className: "mila-bond-frame", "aria-hidden": "true" }, [
            el("span", { className: "mila-bond-corner tl" }),
            el("span", { className: "mila-bond-corner tr" }),
            el("span", { className: "mila-bond-corner bl" }),
            el("span", { className: "mila-bond-corner br" }),
            el("span", { className: "mila-bond-diamond top" }),
            el("span", { className: "mila-bond-diamond bottom" })
          ])
        );
        paper.appendChild(
          el("div", { className: "mila-bond-watermark", "aria-hidden": "true" }, [
            el("img", { src: logoSrc(), alt: "" }),
            el("span", { text: (b.name || "MILA HOSPITALITY CONSULTANT").toUpperCase() })
          ])
        );
      }

      const live = { summaryLabel: null, summaryBig: null, summarySub: null, wordsText: null, totalsHost: null, colophon: null };

      function refreshLive() {
        const t = calculateTotals(d);
        if (isProposalOnly) {
          if (live.summaryLabel) live.summaryLabel.textContent = "Engagement Proposal";
          const customSummary = String(d.summaryTitle || "").trim() || "Scope & Deliverables";
          if (live.summarySub) live.summarySub.textContent = d.dueDate ? `No pricing included  •  Valid until ${formatDisplayDate(d.dueDate)}` : `${customSummary} Only (No Pricing)`;
        } else if (isQuoteMode) {
          if (live.summaryLabel) live.summaryLabel.textContent = d.status === "APPROVED" ? "Approved Estimate" : "Estimated Total";
          if (live.summaryBig) live.summaryBig.textContent = formatMoney(t.grandTotal, d.currency);
          if (live.summarySub) live.summarySub.textContent = d.status === "APPROVED" ? "Approved by client — Ready to proceed" : (d.dueDate ? `Valid until ${formatDisplayDate(d.dueDate)}` : "Subject to MILA consultancy terms");
        } else {
          if (live.summaryLabel) live.summaryLabel.textContent = d.status === "PAID" ? "Amount Paid" : (t.amountPaid > 0 ? "Balance Due" : "Total Payable");
          if (live.summaryBig) live.summaryBig.textContent = formatMoney(d.status === "PAID" ? t.grandTotal : t.balanceDue, d.currency);
          if (live.summarySub) live.summarySub.textContent = d.status === "PAID" ? "Settled in full — Thank you" : (d.dueDate ? `Payable by ${formatDisplayDate(d.dueDate)}` : "Payable upon receipt");
        }
        if (live.wordsText) live.wordsText.textContent = numberToWords(t.grandTotal, d.currency);
        if (live.colophon) live.colophon.textContent = [b.name, b.email, b.phone, b.website].filter(Boolean).join("  •  ");
        if (!isProposalOnly) renderTotals(t);
      }

      const logoInput = el("input", {
        type: "file", accept: "image/*", className: "hidden",
        onChange: async (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          try { b.logoDataUrl = await compressImageFile(f, 360); persistBusiness(); render(); notify("Logo updated!"); }
          catch (err) { notify(err.message || "Could not load logo"); }
        }
      });

      const sigInput = el("input", {
        type: "file", accept: "image/*", className: "hidden",
        onChange: async (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          try { b.signatureDataUrl = await compressImageFile(f, 480); persistBusiness(); render(); notify("Signature added!"); }
          catch (err) { notify(err.message || "Could not load signature"); }
        }
      });

      function pInput(props, val, onUpd, hideEmpty) {
        const node = el("input", Object.assign({ value: val || "" }, props, {
          className: "mila-p-input " + (props.className || "") + (hideEmpty ? " hide-empty" : ""),
          onInput: (e) => { onUpd(e.target.value); if (hideEmpty) markEmptyClass(node, e.target.value); }
        }));
        if (hideEmpty) markEmptyClass(node, val);
        return node;
      }

      function pTextarea(props, val, onUpd, hideEmpty) {
        const node = el("textarea", Object.assign({ rows: 1, value: val || "" }, props, {
          className: "mila-p-textarea " + (props.className || "") + (hideEmpty ? " hide-empty" : ""),
          onInput: (e) => { onUpd(e.target.value); autoGrow(node); if (hideEmpty) markEmptyClass(node, e.target.value); }
        }));
        if (hideEmpty) markEmptyClass(node, val);
        requestAnimationFrame(() => autoGrow(node));
        return node;
      }

      // Top Centered Document Title Banner
      const docTitleBanner = el("div", { className: "mila-p-topbanner" }, [
        el("span", { className: "mila-p-topbanner-rule", "aria-hidden": "true" }),
        el("select", {
          className: "mila-p-select mila-p-doctype",
          value: d.docType,
          onChange: (e) => {
            const nextType = e.target.value;
            const prevType = d.docType;
            d.docType = nextType;
            if (!d.id) {
              if (nextType === "PROPOSAL_ONLY" && /-QT-/i.test(d.invoiceNumber || "")) {
                d.invoiceNumber = d.invoiceNumber.replace(/-QT-/i, "-PR-");
              } else if (prevType === "PROPOSAL_ONLY" && nextType !== "PROPOSAL_ONLY" && /-PR-/i.test(d.invoiceNumber || "")) {
                d.invoiceNumber = d.invoiceNumber.replace(/-PR-/i, "-QT-");
              }
            }
            if (nextType === "PROPOSAL_ONLY" && (!d.acceptanceNote || d.acceptanceNote === DEFAULT_ACCEPTANCE_NOTE)) {
              d.acceptanceNote = DEFAULT_PROPOSAL_ONLY_ACCEPTANCE_NOTE;
            } else if (nextType !== "PROPOSAL_ONLY" && d.acceptanceNote === DEFAULT_PROPOSAL_ONLY_ACCEPTANCE_NOTE) {
              d.acceptanceNote = DEFAULT_ACCEPTANCE_NOTE;
            }
            persistDraft();
            render();
          }
        }, DOC_LIST.map((dt) => el("option", { value: dt.id, text: dt.label, selected: d.docType === dt.id ? "selected" : null }))),
        el("span", { className: "mila-p-topbanner-rule", "aria-hidden": "true" })
      ]);

      // Header
      const header = el("div", { className: "mila-p-header" }, [
        el("div", { className: "mila-p-brand" }, [
          logoInput,
          el("button", {
            type: "button",
            className: "mila-p-logo-btn",
            onClick: () => { if (!state.cleanPreview) logoInput.click(); }
          }, [
            el("img", { src: logoSrc(), alt: b.name || "MILA" }),
            el("span", { className: "mila-p-logo-tag editor-only", text: "Logo" })
          ]),
          el("div", { className: "mila-p-company" }, [
            pInput({ className: "mila-p-company-name", placeholder: "Business Name" }, b.name, (v) => { b.name = v; persistBusiness(); refreshLive(); }, false),
            pInput({ className: "mila-p-company-tag", placeholder: "Tagline" }, b.tagline, (v) => { b.tagline = v; persistBusiness(); }, true),
            pTextarea(
              { className: "mila-p-meta", placeholder: isProposalOnly ? "MILA Office Address (Bengaluru HQ / Street, City, PIN)" : "Office Address" },
              b.address,
              (v) => { b.address = v; persistBusiness(); },
              !isProposalOnly
            ),
            el("div", { className: "mila-p-grid2" }, [
              pInput({ className: "mila-p-meta", type: "tel", placeholder: "Phone" }, b.phone, (v) => { b.phone = v; persistBusiness(); refreshLive(); }, true),
              pInput({ className: "mila-p-meta", type: "email", placeholder: "Email" }, b.email, (v) => { b.email = v; persistBusiness(); refreshLive(); }, true),
              !isProposalOnly
                ? pInput({ className: "mila-p-meta", placeholder: "GSTIN (optional)" }, b.gstin && !/@|\.in\b|\.com\b|http/i.test(b.gstin) ? b.gstin : "", (v) => { b.gstin = v.toUpperCase(); persistBusiness(); }, true)
                : null,
              pInput({ className: "mila-p-meta", placeholder: "Website" }, b.website, (v) => { b.website = v.trim(); if (b.pan && /@|\.in\b|\.com\b|http/i.test(b.pan)) b.pan = ""; persistBusiness(); }, true)
            ]),
            pInput({ className: "mila-p-meta", placeholder: "MSME / Udyam Reg. No. (e.g., UDYAM-KA-03-XXXXXXX)" }, b.udyamNumber ? `MSME / Udyam Reg. No: ${b.udyamNumber}` : "", (v) => { b.udyamNumber = v.replace(/^MSME\s*\/\s*Udyam\s*Reg\.?\s*No:?\s*/i, "").trim().toUpperCase(); persistBusiness(); }, true)
          ])
        ]),
        el("div", { className: "mila-p-docmeta" }, [
          (() => {
            const stSel = el("select", {
              className: `mila-p-select mila-p-status st-${d.status}`,
              value: d.status,
              onChange: (e) => {
                d.status = e.target.value;
                stSel.className = `mila-p-select mila-p-status st-${d.status}`;
                persistDraft();
                refreshLive();
              }
            }, STATUS_LIST.map((s) => el("option", { value: s.id, text: s.label, selected: d.status === s.id ? "selected" : null })));
            return stSel;
          })(),
          el("div", { className: "mila-p-meta-rows" }, [
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: isProposalOnly ? "Proposal No" : (isQuoteMode ? "Quotation No" : "Invoice No") }),
              pInput({ className: "mila-p-meta-val", placeholder: isProposalOnly ? "MILA-PR-2026-001" : (isQuoteMode ? "MILA-QT-2026-001" : "MILA-2026-001") }, d.invoiceNumber, (v) => { d.invoiceNumber = v; persistDraft(); }, false)
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: isProposalOnly ? "Proposal Date" : (isQuoteMode ? "Quote Date" : "Issue Date") }),
              el("input", { type: "date", className: "mila-p-input mila-p-meta-val", value: d.issueDate || "", onChange: (e) => { d.issueDate = e.target.value; persistDraft(); } })
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: isQuoteMode ? "Valid Until" : "Due Date" }),
              el("input", { type: "date", className: "mila-p-input mila-p-meta-val", value: d.dueDate || "", onChange: (e) => { d.dueDate = e.target.value; persistDraft(); refreshLive(); } })
            ]),
            !isProposalOnly
              ? el("div", { className: "mila-p-meta-row editor-only" }, [
                  el("span", { text: "Currency" }),
                  el("select", {
                    className: "mila-p-select mila-p-meta-val",
                    value: d.currency,
                    onChange: (e) => { d.currency = e.target.value; b.defaultCurrency = d.currency; persistBusiness(); persistDraft(); render(); }
                  }, CURRENCIES.map((c) => el("option", { value: c.code, text: `${c.code} (${c.symbol.trim()})`, selected: d.currency === c.code ? "selected" : null })))
                ])
              : null
          ])
        ])
      ]);

      // Billed To + Summary Card
      const clientChoices = getCombinedClientChoices();
      const clientPicker = clientChoices.length
        ? el("select", {
            className: "mila-p-picker editor-only",
            onChange: (e) => {
              const c = clientChoices.find((x) => x.choiceId === e.target.value);
              if (!c) return;
              d.clientCompany = c.company || "";
              d.clientName = c.name || "";
              d.clientPhone = c.phone || "";
              d.clientEmail = c.email || "";
              d.clientGstin = c.gstin || "";
              d.clientAddress = c.address || "";
              if (c.project) d.projectTitle = c.project;
              persistDraft();
              render();
              notify(`Loaded ${c.company || c.name}`);
            }
          }, [el("option", { value: "", text: "Autofill Client / Lead..." })].concat(
            clientChoices.map((c) => el("option", { value: c.choiceId, text: c.label }))
          ))
        : null;

      live.summaryLabel = el("div", { className: "mila-p-kicker", text: isProposalOnly ? "Engagement Proposal" : "Total Payable" });
      live.summaryBig = isProposalOnly
        ? pInput(
            {
              className: "mila-p-bigamt mila-p-summary-input",
              placeholder: "Scope & Deliverables",
              title: "Click to rename this proposal heading",
              "aria-label": "Proposal summary heading"
            },
            d.summaryTitle !== undefined ? d.summaryTitle : "Scope & Deliverables",
            (v) => {
              d.summaryTitle = v;
              persistDraft();
              if (live.summarySub && !d.dueDate) {
                const heading = String(v || "").trim() || "Scope & Deliverables";
                live.summarySub.textContent = `${heading} Only (No Pricing)`;
              }
            },
            false
          )
        : el("div", {
            className: "mila-p-bigamt"
          });
      live.summarySub = el("div", { className: "mila-p-subcap" });

      const projWrap = el("div", { className: "mila-p-proj hide-empty" }, [
        el("div", { className: "mila-p-kicker", text: "Project / Engagement" }),
        pInput({ className: "mila-p-proj-input", placeholder: "e.g., Pre-Opening Bar & Kitchen Launch" }, d.projectTitle, (v) => {
          d.projectTitle = v; markEmptyClass(projWrap, v); persistDraft();
        }, false)
      ]);
      markEmptyClass(projWrap, d.projectTitle);

      const parties = el("div", { className: "mila-p-parties" }, [
        el("div", {}, [
          el("div", { className: "mila-p-kicker-row" }, [
            el("span", { className: "mila-p-kicker", text: isQuoteMode ? "Prepared For" : "Billed To" }),
            clientPicker
          ]),
          pInput({ className: "mila-p-client-name", placeholder: "Client Hotel / Restaurant / Company Name *" }, d.clientCompany, (v) => { d.clientCompany = v; persistDraft(); }, false),
          pInput({ className: "mila-p-meta", placeholder: "Contact Person Name" }, d.clientName, (v) => { d.clientName = v; persistDraft(); }, true),
          pTextarea({ className: "mila-p-meta", placeholder: isProposalOnly ? "Client / Property Address" : "Client Billing Address" }, d.clientAddress, (v) => { d.clientAddress = v; persistDraft(); }, true),
          el("div", { className: "mila-p-grid2" }, [
            pInput({ className: "mila-p-meta", type: "tel", placeholder: "Client Phone / WhatsApp" }, d.clientPhone, (v) => { d.clientPhone = v; persistDraft(); }, true),
            pInput({ className: "mila-p-meta", type: "email", placeholder: "Client Email" }, d.clientEmail, (v) => { d.clientEmail = v; persistDraft(); }, true),
            !isProposalOnly
              ? pInput({ className: "mila-p-meta", placeholder: "Client GSTIN (optional)" }, d.clientGstin, (v) => { d.clientGstin = v.toUpperCase(); persistDraft(); }, true)
              : null
          ])
        ]),
        el("div", { className: "mila-p-summary" }, [
          el("div", {}, [live.summaryLabel, live.summaryBig, live.summarySub]),
          projWrap
        ])
      ]);

      // Table
      const tbody = el("tbody");
      function renderRows() {
        clearNode(tbody);
        d.items.forEach((item, idx) => {
          if (isProposalOnly) {
            tbody.appendChild(
              el("tr", {}, [
                el("td", { className: "center", style: "width:42px;color:#766d5f;font-weight:700;vertical-align:top;padding-top:14px;", text: String(idx + 1) }),
                el("td", {}, [
                  pInput({ className: "mila-p-item-title", placeholder: "Scope phase or deliverable heading..." }, item.title, (v) => { item.title = v; persistDraft(); }, false),
                  pTextarea({ className: "mila-p-item-desc", placeholder: "Detailed scope of work & key deliverables..." }, item.description, (v) => { item.description = v; persistDraft(); }, true)
                ]),
                el("td", { className: "center editor-only", style: "width:34px;vertical-align:top;padding-top:12px;" }, [
                  d.items.length > 1
                    ? el("button", {
                        type: "button", className: "mila-p-delrow", text: "×",
                        onClick: () => { d.items.splice(idx, 1); persistDraft(); renderRows(); refreshLive(); }
                      })
                    : null
                ])
              ])
            );
            return;
          }
          const lineCell = el("td", {
            className: "num mila-p-linetotal",
            text: formatMoney((Number(item.qty) || 0) * (Number(item.rate) || 0), d.currency)
          });
          tbody.appendChild(
            el("tr", {}, [
              el("td", { className: "center", style: "width:34px;color:#766d5f;font-weight:700;", text: String(idx + 1) }),
              el("td", {}, [
                pInput({ className: "mila-p-item-title", placeholder: "Service title..." }, item.title, (v) => { item.title = v; persistDraft(); }, false),
                pTextarea({ className: "mila-p-item-desc", placeholder: "Optional scope description..." }, item.description, (v) => { item.description = v; persistDraft(); }, true)
              ]),
              el("td", { className: "center", style: "width:74px;" }, [
                pInput({ className: "mila-p-item-sac", placeholder: "998311" }, item.sac, (v) => { item.sac = v; persistDraft(); }, true)
              ]),
              el("td", { className: "num", style: "width:62px;" }, [
                el("input", {
                  type: "number", min: "0", step: "any", className: "mila-p-input mila-p-num", value: item.qty,
                  onInput: (e) => {
                    item.qty = Number(e.target.value) || 0;
                    lineCell.textContent = formatMoney(item.qty * (Number(item.rate) || 0), d.currency);
                    persistDraft(); refreshLive();
                  }
                })
              ]),
              el("td", { className: "num", style: "width:106px;" }, [
                el("input", {
                  type: "number", min: "0", step: "any", className: "mila-p-input mila-p-num", value: item.rate,
                  onInput: (e) => {
                    item.rate = Number(e.target.value) || 0;
                    lineCell.textContent = formatMoney((Number(item.qty) || 0) * item.rate, d.currency);
                    persistDraft(); refreshLive();
                  }
                })
              ]),
              lineCell,
              el("td", { className: "center editor-only", style: "width:32px;" }, [
                d.items.length > 1
                  ? el("button", {
                      type: "button", className: "mila-p-delrow", text: "×",
                      onClick: () => { d.items.splice(idx, 1); persistDraft(); renderRows(); refreshLive(); }
                    })
                  : null
              ])
            ])
          );
        });
      }

      const table = el("table", { className: "mila-p-table" }, [
        el("thead", {}, [
          el(
            "tr",
            {},
            isProposalOnly
              ? [
                  el("th", { className: "center", style: "width:42px;", text: "#" }),
                  el("th", {}, [
                    pInput(
                      {
                        className: "mila-p-th-input",
                        placeholder: "Scope of Work & Deliverables",
                        title: "Click to edit this section heading (e.g., Scope of Work, Deliverables, Bar Consultancy Scope)",
                        "aria-label": "Scope of Work table heading"
                      },
                      d.tableHeaderTitle !== undefined ? d.tableHeaderTitle : "Scope of Work & Deliverables",
                      (v) => { d.tableHeaderTitle = v; persistDraft(); },
                      false
                    )
                  ]),
                  el("th", { className: "center editor-only", style: "width:34px;", text: "" })
                ]
              : [
                  el("th", { className: "center", text: "#" }),
                  el("th", { text: "Service / Description" }),
                  el("th", { className: "center", text: "SAC" }),
                  el("th", { className: "num", text: "Qty" }),
                  el("th", { className: "num", text: `Rate (${getCurrencyMeta(d.currency).symbol.trim()})` }),
                  el("th", { className: "num", text: "Amount" }),
                  el("th", { className: "center editor-only", text: "" })
                ]
          )
        ]),
        tbody
      ]);
      renderRows();

      const presetsBar = el("div", { className: "mila-p-addbar editor-only" }, [
        el("button", {
          type: "button", className: "mila-p-addbtn", text: isProposalOnly ? "+ Add Scope / Deliverable Row" : "+ Add Service Row",
          onClick: () => { d.items.push({ id: uid(), title: "", description: "", sac: isProposalOnly ? "" : "998311", qty: 1, rate: 0 }); persistDraft(); renderRows(); }
        }),
        el("div", { className: "mila-p-presets" }, [
          isQuoteMode
            ? el("button", {
                type: "button",
                className: "mila-p-preset",
                style: "border-color:#2c7a56;background:rgba(44,122,86,0.14);color:#18573a;font-weight:700;",
                text: "★ Kathe Specialty Coffee (12-Week Only Proposal)",
                onClick: loadKatheCoffeeProposalTemplate
              })
            : null,
          isQuoteMode && typeof opts.onOpenTransformationProposal === "function"
            ? el("button", {
                type: "button",
                className: "mila-p-preset",
                style: "border-color:#8f6f39;background:rgba(181,148,91,0.22);color:#171410;font-weight:700;",
                text: "★ SOL55 Transformation Proposal (16-Page MILA Deck)",
                onClick: () => opts.onOpenTransformationProposal()
              })
            : null,
          isQuoteMode
            ? el("button", {
                type: "button",
                className: "mila-p-preset",
                style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
                text: "★ Pre-Opening: Complete Bar Consultancy (Full Proposal)",
                onClick: loadCompleteBarPreOpeningTemplate
              })
            : null,
          isQuoteMode
            ? el("button", {
                type: "button",
                className: "mila-p-preset",
                style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
                text: "★ Restaurant & Café Development (Full Proposal)",
                onClick: loadRestaurantCafeTemplate
              })
            : null,
          isQuoteMode
            ? el("button", {
                type: "button",
                className: "mila-p-preset",
                style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
                text: "★ Bar & Beverage Consultancy (Full Proposal)",
                onClick: loadBarBeverageTemplate
              })
            : null,
          isQuoteMode
            ? el("button", {
                type: "button",
                className: "mila-p-preset",
                style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
                text: "★ Hospitality Training & Staff Development (Full Proposal)",
                onClick: loadHospitalityTrainingTemplate
              })
            : null,
          isQuoteMode
            ? el("button", {
                type: "button",
                className: "mila-p-preset",
                style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
                text: "★ Hospitality Operations Management (Full Proposal)",
                onClick: loadOperationsManagementTemplate
              })
            : null,
          isQuoteMode
            ? el("button", {
                type: "button",
                className: "mila-p-preset",
                style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
                text: "★ Recruitment & Talent Acquisition (Full Proposal)",
                onClick: loadRecruitmentTalentTemplate
              })
            : null
        ].concat(HOSPITALITY_PRESETS.map((pr) =>
          el("button", {
            type: "button", className: "mila-p-preset", text: pr.label,
            onClick: () => {
              if (d.items.length === 1 && Number(d.items[0].rate) === 0) d.items[0] = Object.assign({ id: uid() }, pr);
              else d.items.push(Object.assign({ id: uid() }, pr));
              persistDraft(); renderRows(); refreshLive(); notify(`Added ${pr.title}`);
            }
          })
        )))
      ]);

      // Bottom Left: Words + Bank/UPI
      live.wordsText = el("span");
      const wordsBox = el("div", { className: "mila-p-words" }, [el("strong", { text: "Amount in Words: " }), live.wordsText]);

      function hasBank() { return Boolean((b.bankName || b.accountNumber || b.ifsc || b.upiId || "").trim()); }
      const bankCard = el("div", { className: "mila-p-bank hide-empty" }, [
        el("div", { className: "mila-p-kicker", text: "Bank & UPI Payment Details" })
      ]);
      [
        ["Account Name", "accountName", "MILA Hospitality Consultant", false],
        ["Bank Name", "bankName", "e.g., HDFC Bank", false],
        ["Account No.", "accountNumber", "Enter account number", false],
        ["IFSC / SWIFT", "ifsc", "e.g., HDFC0001234", true],
        ["UPI ID", "upiId", "e.g., mila@okhdfcbank", false]
      ].forEach(([lbl, key, ph, up]) => {
        const row = el("div", { className: "mila-p-bank-row hide-empty" }, [
          el("span", { text: lbl }),
          pInput({ className: "mila-p-bank-val", placeholder: ph }, b[key], (v) => {
            b[key] = up ? v.toUpperCase() : v;
            markEmptyClass(row, b[key]);
            markEmptyClass(bankCard, hasBank());
            persistBusiness();
          }, false)
        ]);
        markEmptyClass(row, b[key]);
        bankCard.appendChild(row);
      });
      markEmptyClass(bankCard, hasBank());

      // Bottom Right: Totals
      live.totalsHost = el("div", { className: "mila-p-totals" });

      function renderTotals(t) {
        const host = live.totalsHost;
        if (!host) return;
        const activeId = document.activeElement && document.activeElement.id;
        clearNode(host);

        host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: "Subtotal" }), el("strong", { text: formatMoney(t.subtotal, d.currency) })]));

        host.appendChild(
          el("div", { className: "mila-pt-row hide-empty" + (t.discountAmount <= 0 ? " is-empty" : "") }, [
            el("div", { className: "mila-pt-ctrl" }, [
              el("span", { text: "Discount" }),
              el("select", {
                className: "mila-p-select mila-pt-sel editor-only",
                value: d.discountType,
                onChange: (e) => { d.discountType = e.target.value; persistDraft(); refreshLive(); }
              }, [
                el("option", { value: "FLAT", text: getCurrencyMeta(d.currency).symbol.trim(), selected: d.discountType === "FLAT" ? "selected" : null }),
                el("option", { value: "PERCENT", text: "%", selected: d.discountType === "PERCENT" ? "selected" : null })
              ]),
              el("input", {
                id: "milaInvDiscIn", type: "number", min: "0", step: "any", className: "mila-p-input mila-pt-in editor-only", value: d.discountValue,
                onInput: (e) => { d.discountValue = Number(e.target.value) || 0; persistDraft(); refreshLive(); }
              })
            ]),
            el("strong", { text: t.discountAmount > 0 ? "-" + formatMoney(t.discountAmount, d.currency) : formatMoney(0, d.currency) })
          ])
        );

        host.appendChild(
          el("div", { className: "mila-pt-row editor-only" }, [
            el("div", { className: "mila-pt-ctrl" }, [
              el("select", {
                className: "mila-p-select mila-pt-sel",
                value: d.taxMode,
                onChange: (e) => { d.taxMode = e.target.value; b.defaultTaxMode = d.taxMode; persistBusiness(); persistDraft(); refreshLive(); }
              }, TAX_MODES.map((tm) => el("option", { value: tm.id, text: tm.label, selected: d.taxMode === tm.id ? "selected" : null }))),
              d.taxMode !== "NONE"
                ? el("input", {
                    id: "milaInvTaxIn", type: "number", min: "0", max: "100", step: "any", className: "mila-p-input mila-pt-in", value: d.taxRate,
                    onInput: (e) => { d.taxRate = Number(e.target.value) || 0; b.defaultTaxRate = d.taxRate; persistBusiness(); persistDraft(); refreshLive(); }
                  })
                : null,
              d.taxMode !== "NONE" ? el("span", { text: "%" }) : null
            ]),
            el("strong", { text: formatMoney(t.taxAmount, d.currency) })
          ])
        );

        if (d.taxMode === "CGST_SGST" && t.taxRate > 0) {
          host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: `CGST (${t.taxRate / 2}%)` }), el("strong", { text: formatMoney(t.cgstAmount, d.currency) })]));
          host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: `SGST (${t.taxRate / 2}%)` }), el("strong", { text: formatMoney(t.sgstAmount, d.currency) })]));
        } else if (d.taxMode === "IGST" && t.taxRate > 0) {
          host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: `IGST (${t.taxRate}%)` }), el("strong", { text: formatMoney(t.igstAmount, d.currency) })]));
        } else if (d.taxMode === "CUSTOM" && t.taxRate > 0) {
          host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: `Tax (${t.taxRate}%)` }), el("strong", { text: formatMoney(t.taxAmount, d.currency) })]));
        }

        host.appendChild(el("div", { className: "mila-pt-row grand" }, [el("span", { text: "Grand Total" }), el("strong", { text: formatMoney(t.grandTotal, d.currency) })]));

        host.appendChild(
          el("div", { className: "mila-pt-row hide-empty" + (t.amountPaid <= 0 ? " is-empty" : "") }, [
            el("div", { className: "mila-pt-ctrl" }, [
              el("span", { text: "Advance / Paid" }),
              el("input", {
                id: "milaInvAdvIn", type: "number", min: "0", step: "any", className: "mila-p-input mila-pt-in editor-only", value: d.amountPaid,
                onInput: (e) => { d.amountPaid = Number(e.target.value) || 0; persistDraft(); refreshLive(); }
              })
            ]),
            el("strong", { text: t.amountPaid > 0 ? "-" + formatMoney(t.amountPaid, d.currency) : formatMoney(0, d.currency) })
          ])
        );

        if (t.amountPaid > 0) {
          host.appendChild(el("div", { className: "mila-pt-row balance" }, [el("span", { text: "Balance Due" }), el("strong", { text: formatMoney(t.balanceDue, d.currency) })]));
        }

        if (activeId && ["milaInvDiscIn", "milaInvTaxIn", "milaInvAdvIn"].includes(activeId)) {
          const back = document.getElementById(activeId);
          if (back) back.focus();
        }
      }

      // Footer & Quotation Sections
      const showQuoteStructure = isQuoteMode || isQuotationDoc(d);

      const notesGrp = el("div", { className: "hide-empty" + (showQuoteStructure ? " mila-p-notes-row" : "") }, [
        el("div", { className: "mila-p-kicker", text: showQuoteStructure ? "Project Notes" : "Notes" }),
        pTextarea({ className: "mila-p-foottext", placeholder: "Optional client note..." }, d.notes, (v) => { d.notes = v; markEmptyClass(notesGrp, v); persistDraft(); }, false)
      ]);
      markEmptyClass(notesGrp, d.notes);

      function openSignatureCreator() {
        if (window.MilaSignatureStudio && typeof window.MilaSignatureStudio.open === "function") {
          window.MilaSignatureStudio.open({
            initialName: b.signatoryName || "",
            currentDataUrl: b.signatureDataUrl || "",
            onSave: (dataUrl, typedName) => {
              b.signatureDataUrl = dataUrl;
              if (typedName && (!b.signatoryName || /^authorized signatory$/i.test(b.signatoryName.trim()))) {
                b.signatoryName = typedName;
              }
              persistBusiness();
              render();
              notify("Signature saved! Applied to all Invoices, Quotations & Agreements.");
            },
            onRemove: () => {
              b.signatureDataUrl = "";
              persistBusiness();
              render();
              notify("Signature removed.");
            }
          });
        } else {
          sigInput.click();
        }
      }

      const sigBlock = el("div", { className: "mila-p-sigblock" }, [
        sigInput,
        el("button", {
          type: "button",
          className: "mila-p-sigbtn" + (b.signatureDataUrl ? "" : " editor-only"),
          onClick: () => { if (!state.cleanPreview) openSignatureCreator(); }
        }, b.signatureDataUrl ? [el("img", { src: b.signatureDataUrl, alt: "Signature" })] : [el("span", { text: "+ Tap to Create or Upload Signature" })]),
        b.signatureDataUrl
          ? el("div", { className: "editor-only", style: "display:flex;gap:6px;flex-wrap:wrap;justify-content:center;" }, [
              el("button", { type: "button", className: "mila-p-preset", text: "Edit / Redraw", onClick: () => openSignatureCreator() }),
              el("button", { type: "button", className: "mila-p-preset", text: "Remove", onClick: () => { b.signatureDataUrl = ""; persistBusiness(); render(); } })
            ])
          : null,
        el("div", { className: "mila-p-sigline" }, [
          pInput({ className: "mila-p-signame", placeholder: "Authorized Signatory" }, b.signatoryName, (v) => { b.signatoryName = v; persistBusiness(); }, false),
          pInput({ className: "mila-p-sigrole", placeholder: "MILA Hospitality Consultant" }, b.signatoryRole, (v) => { b.signatoryRole = v; persistBusiness(); }, true)
        ])
      ]);

      let bottomFlowNodes = [];

      if (!showQuoteStructure) {
        // Standard Invoice Footer
        const termsGrp = el("div", { className: "hide-empty" }, [
          el("div", { className: "mila-p-kicker", text: "Terms & Conditions" }),
          pTextarea({ className: "mila-p-foottext", placeholder: "Payment terms..." }, d.terms, (v) => {
            d.terms = v;
            b.defaultTerms = v;
            markEmptyClass(termsGrp, v);
            persistBusiness();
            persistDraft();
          }, false)
        ]);
        markEmptyClass(termsGrp, d.terms);
        bottomFlowNodes = [
          el("div", { className: "mila-p-footer" }, [el("div", {}, [notesGrp, termsGrp]), sigBlock])
        ];
      } else {
        // Proposal & Quotation Flow:
        // 1. Work & Quotation (already above) + Project Notes
        // 2. Full Editable Terms & Conditions (directly below Work & Quotation)
        // 3. MILA Signatory + Acceptance & Confirmation (at the very last!)
        if (!Array.isArray(d.termsClauses)) {
          d.termsClauses = getEffectiveQuoteClauses(d);
          persistDraft();
        }

        const clausesHost = el("div", { className: "mila-tc-clauses" });
        function renderQuoteClauses() {
          clearNode(clausesHost);
          d.termsClauses.forEach((cl, idx) => {
            clausesHost.appendChild(
              el("div", { className: "mila-tc-clause" }, [
                el("div", { className: "mila-tc-clause-head" }, [
                  el("span", { className: "mila-tc-clause-num", text: `${idx + 1}.` }),
                  pInput({ className: "mila-tc-clause-title", placeholder: "Clause Title (e.g., Payment Terms)" }, cl.title, (v) => { cl.title = v; persistDraft(); }, false),
                  el("div", { className: "mila-tc-clause-tools editor-only" }, [
                    idx > 0
                      ? el("button", {
                          type: "button", className: "mila-tc-mini", title: "Move Up", text: "↑",
                          onClick: () => {
                            const tmp = d.termsClauses[idx - 1];
                            d.termsClauses[idx - 1] = d.termsClauses[idx];
                            d.termsClauses[idx] = tmp;
                            persistDraft(); renderQuoteClauses();
                          }
                        })
                      : null,
                    idx < d.termsClauses.length - 1
                      ? el("button", {
                          type: "button", className: "mila-tc-mini", title: "Move Down", text: "↓",
                          onClick: () => {
                            const tmp = d.termsClauses[idx + 1];
                            d.termsClauses[idx + 1] = d.termsClauses[idx];
                            d.termsClauses[idx] = tmp;
                            persistDraft(); renderQuoteClauses();
                          }
                        })
                      : null,
                    d.termsClauses.length > 1
                      ? el("button", {
                          type: "button", className: "mila-p-delrow", title: "Delete Clause", text: "×",
                          onClick: () => { d.termsClauses.splice(idx, 1); persistDraft(); renderQuoteClauses(); }
                        })
                      : null
                  ])
                ]),
                pTextarea({ className: "mila-tc-clause-body", placeholder: "Write payment term or condition..." }, cl.body, (v) => { cl.body = v; persistDraft(); }, false)
              ])
            );
          });
        }
        renderQuoteClauses();

        const clauseAddBar = el("div", { className: "mila-p-addbar editor-only" }, [
          el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;align-items:center;" }, [
            el("button", {
              type: "button", className: "mila-p-addbtn", text: isProposalOnly ? "+ Add Deliverable / Note Section" : "+ Add Term / Clause",
              onClick: () => {
                d.termsClauses.push({ id: uid(), title: isProposalOnly ? "Additional Deliverable / Note" : "Additional Term", body: "" });
                persistDraft(); renderQuoteClauses();
              }
            }),
            el("button", {
              type: "button", className: "mila-p-preset", text: "Import from T&C Studio",
              onClick: () => {
                const imported = loadStudioTermsClauses();
                if (!imported) {
                  notify("No custom Terms & Conditions saved yet — using MILA default clauses.");
                  return;
                }
                d.termsClauses = imported;
                persistDraft(); renderQuoteClauses();
                notify(`Imported ${imported.length} clauses from Terms & Conditions Studio!`);
              }
            })
          ]),
          el("div", {
            style: "font-size:10.5px;font-weight:700;letter-spacing:0.7px;text-transform:uppercase;color:#8f6f39;margin-top:4px;",
            text: "Tap to Add Service-Specific Terms (8 MILA Services):"
          }),
          el("div", { className: "mila-p-presets" }, [
            el("button", {
              type: "button",
              className: "mila-p-preset",
              style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
              text: "+ Bar Pre-Opening Deliverables, Exclusions & Terms (4 Sections)",
              onClick: () => {
                COMPLETE_BAR_PREOPENING_TEMPLATE.termsClauses.forEach((cl) => {
                  d.termsClauses.push({ id: uid(), title: cl.title, body: cl.body });
                });
                persistDraft(); renderQuoteClauses();
                notify("Added Complete Bar Pre-Opening Deliverables, Exclusions, Commercial Terms & Commitment!");
              }
            }),
            el("button", {
              type: "button",
              className: "mila-p-preset",
              style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
              text: "+ Restaurant & Café Deliverables, Exclusions & Terms (4 Sections)",
              onClick: () => {
                RESTAURANT_CAFE_DEVELOPMENT_TEMPLATE.termsClauses.forEach((cl) => {
                  d.termsClauses.push({ id: uid(), title: cl.title, body: cl.body });
                });
                persistDraft(); renderQuoteClauses();
                notify("Added Restaurant & Café Deliverables, Exclusions, Commercial Terms & Commitment!");
              }
            }),
            el("button", {
              type: "button",
              className: "mila-p-preset",
              style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
              text: "+ Bar & Beverage Deliverables, Exclusions & Terms (4 Sections)",
              onClick: () => {
                BAR_BEVERAGE_CONSULTANCY_TEMPLATE.termsClauses.forEach((cl) => {
                  d.termsClauses.push({ id: uid(), title: cl.title, body: cl.body });
                });
                persistDraft(); renderQuoteClauses();
                notify("Added Bar & Beverage Deliverables, Exclusions, Commercial Terms & Commitment!");
              }
            }),
            el("button", {
              type: "button",
              className: "mila-p-preset",
              style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
              text: "+ Hospitality Training Deliverables, Formats, Exclusions & Terms (5 Sections)",
              onClick: () => {
                HOSPITALITY_TRAINING_TEMPLATE.termsClauses.forEach((cl) => {
                  d.termsClauses.push({ id: uid(), title: cl.title, body: cl.body });
                });
                persistDraft(); renderQuoteClauses();
                notify("Added Hospitality Training Deliverables, Formats, Exclusions, Commercial Terms & Commitment!");
              }
            }),
            el("button", {
              type: "button",
              className: "mila-p-preset",
              style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
              text: "+ Operations Management Objective & Terms (2 Sections)",
              onClick: () => {
                OPERATIONS_MANAGEMENT_TEMPLATE.termsClauses.forEach((cl) => {
                  d.termsClauses.push({ id: uid(), title: cl.title, body: cl.body });
                });
                persistDraft(); renderQuoteClauses();
                notify("Added Operations Management Objective & Terms!");
              }
            }),
            el("button", {
              type: "button",
              className: "mila-p-preset",
              style: "border-color:#b5945b;background:rgba(181,148,91,0.16);color:#6e5222;font-weight:700;",
              text: "+ Recruitment & Talent Objective & Terms (2 Sections)",
              onClick: () => {
                RECRUITMENT_TALENT_TEMPLATE.termsClauses.forEach((cl) => {
                  d.termsClauses.push({ id: uid(), title: cl.title, body: cl.body });
                });
                persistDraft(); renderQuoteClauses();
                notify("Added Recruitment & Talent Objective & Commercial Terms!");
              }
            })
          ].concat(QUOTE_CLAUSE_PRESETS.map((pr) =>
            el("button", {
              type: "button", className: "mila-p-preset", text: pr.label,
              onClick: () => {
                d.termsClauses.push({ id: uid(), title: pr.title, body: pr.body });
                persistDraft(); renderQuoteClauses();
                notify(`Added ${pr.title}`);
              }
            })
          )))
        ]);

        const quoteTermsSection = el("section", { className: "mila-p-terms-section" }, [
          el("div", { className: "mila-p-terms-head" }, [
            el("div", { className: "mila-p-terms-title", text: isProposalOnly ? "KEY DELIVERABLES & ENGAGEMENT NOTES" : "TERMS & CONDITIONS" }),
            el("span", { className: "mila-p-terms-sub", text: isProposalOnly ? "Deliverables, Methodology & Next Steps" : "Payment Terms & Engagement Conditions" })
          ]),
          clausesHost,
          clauseAddBar
        ]);

        const milaIssuedBar = el("div", { className: "mila-p-issuedbar" }, [
          el("div", { className: "mila-p-issued-left" }, [
            el("div", { className: "mila-p-kicker", text: "For & On Behalf Of" }),
            el("div", { className: "mila-p-issued-co", text: b.name || "MILA Hospitality Consultant" }),
            el("div", { className: "mila-p-issued-meta", text: [b.phone, b.email].filter(Boolean).join("  |  ") })
          ]),
          sigBlock
        ]);

        // ACCEPTANCE & CONFIRMATION CARD (VERY LAST)
        const defaultAccNote = isProposalOnly ? DEFAULT_PROPOSAL_ONLY_ACCEPTANCE_NOTE : DEFAULT_ACCEPTANCE_NOTE;
        const acceptanceCard = el("div", { className: "mila-p-acceptance" }, [
          el("div", { className: "mila-p-accept-title", text: "ACCEPTANCE & CONFIRMATION" }),
          pTextarea(
            { className: "mila-p-accept-note", placeholder: defaultAccNote },
            d.acceptanceNote !== undefined ? d.acceptanceNote : defaultAccNote,
            (v) => { d.acceptanceNote = v; persistDraft(); },
            false
          ),
          el("div", { className: "mila-p-accept-body" }, [
            el("div", { className: "mila-p-accept-fields" }, [
              el("div", { className: "mila-p-accept-field" }, [
                pInput({ className: "mila-p-accept-in", placeholder: "Leave blank to sign on print, or type name" }, d.acceptName || "", (v) => { d.acceptName = v; persistDraft(); }, false),
                el("span", { className: "mila-p-accept-lbl", text: "CLIENT NAME / AUTHORIZED PERSON" })
              ]),
              el("div", { className: "mila-p-accept-field" }, [
                pInput({ className: "mila-p-accept-in", placeholder: "e.g., Owner / Managing Director" }, d.acceptDesignation || "", (v) => { d.acceptDesignation = v; persistDraft(); }, false),
                el("span", { className: "mila-p-accept-lbl", text: "DESIGNATION" })
              ]),
              el("div", { className: "mila-p-accept-field" }, [
                el("div", { className: "mila-p-accept-sigline" }),
                el("span", { className: "mila-p-accept-lbl", text: "SIGNATURE" })
              ]),
              el("div", { className: "mila-p-accept-field" }, [
                el("input", {
                  type: "date",
                  className: "mila-p-input mila-p-accept-in",
                  value: d.acceptDate || "",
                  onChange: (e) => { d.acceptDate = e.target.value; persistDraft(); }
                }),
                el("span", { className: "mila-p-accept-lbl", text: "DATE" })
              ])
            ]),
            el("div", { className: "mila-p-sealbox" }, [
              el("span", { text: "COMPANY SEAL / STAMP" })
            ])
          ])
        ]);

        bottomFlowNodes = [
          notesGrp,
          quoteTermsSection,
          milaIssuedBar,
          acceptanceCard
        ];
      }

      const inner = el("div", { className: "mila-pdf-inner" }, [
        docTitleBanner,
        header,
        parties,
        el("div", { className: "mila-p-tablewrap" }, table),
        presetsBar,
        !isProposalOnly
          ? el("div", { className: "mila-p-bottom" }, [el("div", {}, [wordsBox, bankCard]), live.totalsHost])
          : null
      ].concat(bottomFlowNodes));

      live.colophon = el("div", { className: "mila-p-colophon" });
      paper.appendChild(inner);
      paper.appendChild(live.colophon);
      wrap.appendChild(paper);
      refreshLive();
    }

    function renderSavedList(wrap) {
      const cur = state.business.defaultCurrency || "INR";
      if (isQuoteMode) {
        let totalQuoted = 0, approvedVal = 0, approvedCnt = 0, activeVal = 0;
        state.records.forEach((qt) => {
          const t = calculateTotals(qt);
          totalQuoted += t.grandTotal;
          if (qt.status === "APPROVED") { approvedVal += t.grandTotal; approvedCnt += 1; }
          else if (qt.status !== "DECLINED") { activeVal += t.grandTotal; }
        });
        wrap.appendChild(
          el("div", { className: "mila-inv-kpis" }, [
            el("div", { className: "mila-inv-kpi" }, [el("div", { className: "lbl", text: "Total Quoted" }), el("div", { className: "val gold", text: formatMoney(totalQuoted, cur) })]),
            el("div", { className: "mila-inv-kpi" }, [el("div", { className: "lbl", text: "Approved" }), el("div", { className: "val emerald", text: formatMoney(approvedVal, cur) }), el("div", { className: "sub", text: `${approvedCnt} approved` })]),
            el("div", { className: "mila-inv-kpi" }, [el("div", { className: "lbl", text: "Open Proposals" }), el("div", { className: "val amber", text: formatMoney(activeVal, cur) })])
          ])
        );
      } else {
        let billed = 0, collected = 0, pending = 0, paidCnt = 0;
        state.records.forEach((inv) => {
          if (inv.docType === "QUOTATION") return;
          const t = calculateTotals(inv);
          billed += t.grandTotal;
          if (inv.status === "PAID") { collected += t.grandTotal; paidCnt += 1; }
          else { collected += t.amountPaid; pending += t.balanceDue; }
        });

        wrap.appendChild(
          el("div", { className: "mila-inv-kpis" }, [
            el("div", { className: "mila-inv-kpi" }, [el("div", { className: "lbl", text: "Total Billed" }), el("div", { className: "val gold", text: formatMoney(billed, cur) })]),
            el("div", { className: "mila-inv-kpi" }, [el("div", { className: "lbl", text: "Collected" }), el("div", { className: "val emerald", text: formatMoney(collected, cur) }), el("div", { className: "sub", text: `${paidCnt} paid` })]),
            el("div", { className: "mila-inv-kpi" }, [el("div", { className: "lbl", text: "Pending" }), el("div", { className: "val amber", text: formatMoney(pending, cur) })])
          ])
        );
      }

      const listHost = el("div", { className: "mila-inv-savedlist" });
      wrap.appendChild(
        el("input", {
          type: "search",
          className: "mila-inv-search",
          value: state.searchQuery,
          placeholder: isQuoteMode
            ? "Search saved quotations by client, hotel, project, or quote #..."
            : "Search saved invoices by client, hotel, or invoice #...",
          onInput: (e) => { state.searchQuery = e.target.value; drawList(); }
        })
      );
      wrap.appendChild(listHost);

      function drawList() {
        clearNode(listHost);
        const q = state.searchQuery.trim().toLowerCase();
        const filtered = state.records.filter((rec) => {
          if (!q) return true;
          return [rec.invoiceNumber, rec.clientCompany, rec.clientName, rec.projectTitle, rec.clientPhone].join(" ").toLowerCase().includes(q);
        });

        if (!filtered.length) {
          listHost.appendChild(
            el("div", { className: "mila-inv-empty" }, [
              el("h3", { className: "serif", text: `No Saved ${PLURAL} Yet` }),
              el("p", {
                text: isQuoteMode
                  ? "Build a custom service quotation on the Editable PDF tab and tap Save Quotation — every saved quote stays here to edit, delete, download, share, or convert to an invoice."
                  : "Edit your MILA invoice on the Editable PDF tab and tap Save Invoice — every saved invoice stays here to download, share, or edit again anytime."
              }),
              el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-gold", text: "Go to Editable PDF", onClick: () => { state.view = "sheet"; render(); } })
            ])
          );
          return;
        }

        filtered.forEach((rec) => {
          const recIsProposalOnly = isProposalOnlyDoc(rec);
          const t = calculateTotals(rec);
          const settled = isQuoteMode
            ? rec.status === "APPROVED"
            : (rec.status === "PAID" || t.balanceDue <= 0.009);
          const subRight = isQuoteMode
            ? (rec.status === "APPROVED" ? "Approved by Client" : (rec.dueDate ? `Valid until ${formatDisplayDate(rec.dueDate)}` : getStatusLabel(rec)))
            : (settled ? "Paid in full" : `Due: ${formatMoney(t.balanceDue, rec.currency)}`);

          listHost.appendChild(
            el("div", { className: "mila-inv-card" }, [
              el("div", { className: "mila-inv-card-top" }, [
                el("div", {}, [
                  el("div", { className: "mila-inv-num", text: `${rec.invoiceNumber}  •  ${getDocLabel(rec.docType)}  •  ${getStatusLabel(rec)}` }),
                  el("div", { className: "mila-inv-client", text: rec.clientCompany || rec.clientName || "Client" }),
                  el("div", { className: "mila-inv-sub", text: `${rec.projectTitle ? rec.projectTitle + " • " : ""}${formatDisplayDate(rec.issueDate)}` })
                ]),
                el("div", { style: "text-align:right;" }, [
                  el("div", { className: "mila-inv-amt", text: recIsProposalOnly ? "Proposal Only" : formatMoney(t.grandTotal, rec.currency) }),
                  el("div", { className: "mila-inv-due" + (settled ? " paid" : ""), text: subRight })
                ])
              ]),
              el("div", { className: "mila-inv-actions" }, [
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-gold", text: "Edit PDF",
                  onClick: () => { state.draft = JSON.parse(JSON.stringify(rec)); persistDraft(); state.view = "sheet"; state.cleanPreview = false; render(); }
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-emerald", text: "Download PDF",
                  onClick: () => downloadPdf(rec)
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-wa", text: "Share PDF",
                  onClick: () => sharePdfWithClient(rec)
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "WhatsApp Text",
                  onClick: () => shareWhatsApp(rec)
                }),
                isQuoteMode && rec.status !== "APPROVED"
                  ? el("button", {
                      type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Mark Approved",
                      onClick: () => { rec.status = "APPROVED"; saveJson(RECORDS_KEY, state.records); notify(`${recIsProposalOnly ? "Proposal" : "Quotation"} marked Approved!`); render(); }
                    })
                  : null,
                isQuoteMode && recIsProposalOnly
                  ? el("button", {
                      type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Convert to Quotation",
                      onClick: () => {
                        const copy = JSON.parse(JSON.stringify(rec));
                        copy.id = null;
                        copy.recordKind = "quotation";
                        copy.docType = "PROPOSAL_QUOTE";
                        copy.invoiceNumber = nextDocNumber("PROPOSAL_QUOTE");
                        copy.status = "DRAFT";
                        copy.issueDate = todayIso();
                        copy.dueDate = addDaysIso(copy.issueDate, 15);
                        copy.acceptanceNote = DEFAULT_ACCEPTANCE_NOTE;
                        state.draft = copy;
                        persistDraft();
                        state.view = "sheet";
                        state.cleanPreview = false;
                        render();
                        notify(`Converted ${rec.invoiceNumber} to priced Quotation ${copy.invoiceNumber}!`);
                      }
                    })
                  : null,
                isQuoteMode
                  ? el("button", {
                      type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Convert to Invoice",
                      onClick: () => convertQuotationToInvoice(rec)
                    })
                  : null,
                !isQuoteMode && rec.status !== "PAID"
                  ? el("button", {
                      type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Mark Paid",
                      onClick: () => { rec.status = "PAID"; rec.amountPaid = t.grandTotal; saveJson(RECORDS_KEY, state.records); notify("Marked as Paid"); render(); }
                    })
                  : null,
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Duplicate",
                  onClick: () => {
                    const copy = JSON.parse(JSON.stringify(rec));
                    copy.id = null; copy.recordKind = mode; copy.invoiceNumber = nextDocNumber(copy.docType); copy.status = "DRAFT";
                    copy.issueDate = todayIso(); copy.dueDate = addDaysIso(copy.issueDate, isQuoteMode ? 15 : 7); copy.amountPaid = 0;
                    state.draft = copy; persistDraft(); state.view = "sheet"; state.cleanPreview = false; render();
                    notify(`Duplicated as new editable ${recIsProposalOnly ? "proposal" : SINGULAR.toLowerCase()} PDF!`);
                  }
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-danger", text: "Delete",
                  onClick: () => deleteRecordById(rec.id, rec.invoiceNumber)
                })
              ])
            ])
          );
        });
      }

      drawList();

      // Backup / Restore JSON (includes both Invoices & Quotations)
      const restoreIn = el("input", {
        type: "file", accept: "application/json", className: "hidden",
        onChange: (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            try {
              const p = JSON.parse(String(r.result || "{}"));
              if (p.business) state.business = Object.assign({}, DEFAULT_BUSINESS, p.business);
              if (Array.isArray(p.invoices)) saveJson(STORAGE_KEYS.INVOICES, p.invoices);
              if (Array.isArray(p.quotations)) saveJson(STORAGE_KEYS.QUOTATIONS, p.quotations);
              if (Array.isArray(p.clients)) state.clients = p.clients;
              if (Number(p.seq)) saveJson(STORAGE_KEYS.SEQ, Number(p.seq));
              if (Number(p.quoteSeq)) saveJson(STORAGE_KEYS.QUOTE_SEQ, Number(p.quoteSeq));
              state.records = loadJson(RECORDS_KEY, []);
              state.seq = Number(loadJson(SEQ_KEY, 1)) || 1;
              persistBusiness();
              saveJson(STORAGE_KEYS.CLIENTS, state.clients);
              notify("Invoices & Quotations backup restored!");
              render();
            } catch { notify("Invalid backup file."); }
          };
          r.readAsText(f);
        }
      });

      wrap.appendChild(
        el("div", { className: "mila-inv-backup" }, [
          el("div", {}, [
            el("strong", { text: `Backup & Transfer Saved ${PLURAL}` }),
            el("div", { className: "mila-inv-sub", text: "Export or restore all your invoices, quotations, clients, and bank details." })
          ]),
          el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, [
            el("button", {
              type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Export Backup",
              onClick: () => {
                const payload = {
                  exportedAt: new Date().toISOString(),
                  business: state.business,
                  invoices: loadJson(STORAGE_KEYS.INVOICES, []),
                  quotations: loadJson(STORAGE_KEYS.QUOTATIONS, []),
                  clients: state.clients,
                  seq: Number(loadJson(STORAGE_KEYS.SEQ, 1)) || 1,
                  quoteSeq: Number(loadJson(STORAGE_KEYS.QUOTE_SEQ, 1)) || 1
                };
                const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
                triggerBlobDownload(blob, `MILA_Invoices_Quotes_Backup_${todayIso()}.json`);
                notify("Backup exported!");
              }
            }),
            restoreIn,
            el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Import Backup", onClick: () => restoreIn.click() })
          ])
        ])
      );
    }

    // Initialize draft
    const active = loadJson(DRAFT_KEY, null);
    state.draft = active && Array.isArray(active.items) ? active : createBlankDraft();
    render();
  }

  window.MilaInvoiceStudio = {
    render: createStudioController,
    generateInvoicePdfBlob,
    safePdfFileName,
    triggerBlobDownload,
    CONSULTANCY_TEMPLATES: {
      bar_preopening: COMPLETE_BAR_PREOPENING_TEMPLATE,
      restaurant_cafe: RESTAURANT_CAFE_DEVELOPMENT_TEMPLATE,
      bar_beverage: BAR_BEVERAGE_CONSULTANCY_TEMPLATE,
      hospitality_training: HOSPITALITY_TRAINING_TEMPLATE,
      operations_management: OPERATIONS_MANAGEMENT_TEMPLATE,
      recruitment_talent: RECRUITMENT_TALENT_TEMPLATE
    }
  };
})();

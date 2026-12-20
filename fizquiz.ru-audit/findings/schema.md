# Schema / Structured Data — findings

**Category score: 0/100**

## Findings

### [High] No structured data at all

structured_data.block_count = 0 on every page checked. No Organization, no WebSite (with SearchAction), no EducationalOrganization, no Course / LearningResource for topics, no BreadcrumbList, no Quiz/Practice.

**Fix:** Add JSON-LD: (1) Organization + WebSite on all pages via index.html; (2) EducationalOrganization or Course per topic page ('Course' with name, description, provider, about, educationalLevel 'ОГЭ / 9 класс', inLanguage ru); (3) BreadcrumbList per deep page; (4) optionally LearningResource for the practice trainer. Validate with the Rich Results Test and Schema.org validator. Do NOT add FAQPage (no SERP feature since May 2026) or HowTo (deprecated 2023).

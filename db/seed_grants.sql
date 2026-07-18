-- Example seed rows — replace/expand with real scholarships you research.
-- Run after schema.sql.

insert into grants (title, provider, description, eligibility_course, eligibility_income_max, eligibility_category, amount, deadline, apply_url)
values
  ('National Merit Scholarship', 'Ministry of Education', 'Merit-based scholarship for undergraduate students.', 'Any', 800000, 'Any', 'Up to ₹50,000/year', '2026-12-31', 'https://scholarships.gov.in'),
  ('Engineering Excellence Grant', 'State Technical Board', 'Grant for engineering students with strong academic record.', 'Engineering', 600000, 'Any', 'Up to ₹30,000/year', '2026-11-15', 'https://example.edu/grants'),
  ('First Generation Learner Support', 'Private Foundation', 'Support for first-generation college students from low-income families.', 'Any', 300000, 'Any', 'Up to ₹40,000/year', '2026-10-01', 'https://example.org/apply');

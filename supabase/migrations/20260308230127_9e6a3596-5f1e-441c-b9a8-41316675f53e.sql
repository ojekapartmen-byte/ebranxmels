
INSERT INTO public.tasks (title, description, category, status, priority, assignee, due_date, tags) VALUES
('Redesign homepage hero section', 'Update the hero with new branding guidelines and animations', 'design', 'in-progress', 'high', 'Admin', '2026-03-15', ARRAY['UI', 'branding']),
('Implement user authentication flow', 'Set up login, register, and password reset functionality', 'development', 'todo', 'urgent', 'Admin', '2026-03-12', ARRAY['backend', 'auth']),
('SSL certificate renewal', 'Renew and verify SSL certificates for all domains', 'security', 'done', 'high', 'Admin', '2026-03-10', ARRAY['SSL', 'domains']),
('Optimize meta tags for product pages', 'Audit and update meta titles, descriptions, and OG tags', 'seo', 'review', 'medium', 'Admin', '2026-03-14', ARRAY['meta', 'on-page']),
('Create mobile navigation component', 'Build responsive hamburger menu with smooth animations', 'design', 'todo', 'medium', 'Admin', '2026-03-18', ARRAY['mobile', 'navigation']),
('Set up CI/CD pipeline', 'Configure GitHub Actions for automated testing and deployment', 'development', 'in-progress', 'high', 'Admin', '2026-03-16', ARRAY['DevOps', 'automation']),
('Penetration testing report', 'Conduct and document security audit findings', 'security', 'in-progress', 'urgent', 'Admin', '2026-03-11', ARRAY['audit', 'pentest']),
('Build XML sitemap generator', 'Auto-generate sitemaps for dynamic content pages', 'seo', 'todo', 'low', 'Admin', '2026-03-20', ARRAY['sitemap', 'technical']);

INSERT INTO public.reports (title, category, summary, status) VALUES
('Q1 Web Design Progress Report', 'design', 'Overview of all design deliverables completed in Q1 including wireframes, prototypes, and final designs.', 'published'),
('Development Sprint Review #12', 'development', 'Sprint velocity metrics, completed features, and technical debt assessment.', 'published'),
('Monthly Security Audit', 'security', 'Vulnerability scan results, patch status, and compliance checklist.', 'draft'),
('SEO Performance Dashboard', 'seo', 'Organic traffic trends, keyword rankings, and backlink profile analysis.', 'published');

-- Add DELETE policy for reports (admins only)
CREATE POLICY "Admins can delete reports"
ON public.reports FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));
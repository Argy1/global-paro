// The backend is PocketBase (https://globalparo.com/api). This module keeps the old
// import path working: `import { supabase } from "@/integrations/supabase/client"`.
// See src/integrations/pocketbase/compat.ts.
export { supabase } from "@/integrations/pocketbase/compat";

import { useState } from 'react'
import { ShoppingCart, Database, Copy, Check, ExternalLink } from 'lucide-react'

export default function SetupScreen() {
  const [copied, setCopied] = useState(false)

  const envContent = `VITE_SUPABASE_URL=https://your-project.supabase.co\nVITE_SUPABASE_ANON_KEY=your_anon_key_here`

  function copyEnv() {
    navigator.clipboard.writeText(envContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-2xl mb-4 shadow-lg">
            <ShoppingCart className="text-white" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Curtain Store POS</h1>
          <p className="text-gray-500 mt-1">Setup Required</p>
        </div>

        {/* Steps */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 divide-y divide-gray-100">
          {/* Step 1 */}
          <div className="p-5">
            <div className="flex gap-4">
              <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-indigo-600 text-sm">1</div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">Create a Supabase Project</p>
                <p className="text-sm text-gray-500 mt-1">Go to supabase.com → New Project → copy your credentials</p>
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                >
                  Open Supabase Dashboard <ExternalLink size={13} />
                </a>
              </div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="p-5">
            <div className="flex gap-4">
              <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-indigo-600 text-sm">2</div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">Run the SQL Schema</p>
                <p className="text-sm text-gray-500 mt-1">
                  In Supabase → <strong>SQL Editor</strong> → paste and run the file:
                </p>
                <code className="block mt-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 font-mono">
                  supabase/schema.sql
                </code>
              </div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="p-5">
            <div className="flex gap-4">
              <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-indigo-600 text-sm">3</div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">Create <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">.env</code> file</p>
                <p className="text-sm text-gray-500 mt-1">Create a <code className="bg-gray-100 px-1 rounded text-xs">.env</code> file in the project root with:</p>
                <div className="relative mt-2">
                  <pre className="bg-gray-900 text-green-400 rounded-lg p-3 text-xs font-mono leading-relaxed overflow-x-auto">
{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJI...`}
                  </pre>
                  <button
                    onClick={copyEnv}
                    className="absolute top-2 right-2 p-1.5 rounded-md bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
                  >
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Step 4 */}
          <div className="p-5">
            <div className="flex gap-4">
              <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-indigo-600 text-sm">4</div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">Restart the dev server</p>
                <pre className="mt-2 bg-gray-900 text-green-400 rounded-lg p-3 text-xs font-mono">
{`# Stop the server (Ctrl+C), then:
npm run dev`}
                </pre>
              </div>
            </div>
          </div>

          {/* Step 5 */}
          <div className="p-5 bg-indigo-50 rounded-b-2xl">
            <div className="flex gap-4">
              <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-white text-sm">5</div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">Create Admin Account</p>
                <p className="text-sm text-gray-500 mt-1">
                  Supabase Dashboard → <strong>Authentication</strong> → <strong>Users</strong> → <strong>Invite User</strong>
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Then login at <code className="bg-gray-200 px-1 rounded text-xs">/login</code>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Where to find credentials */}
        <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex gap-3">
            <Database size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-amber-800">Where to find your credentials:</p>
              <p className="text-amber-700 mt-1">
                Supabase Dashboard → Your Project → <strong>Settings</strong> → <strong>API</strong>
                <br />
                Copy: <strong>Project URL</strong> and <strong>anon public</strong> key
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

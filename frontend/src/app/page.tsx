import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <main className="text-center">
        <h1 className="text-6xl font-bold text-indigo-900 mb-4">Educhain</h1>
        <p className="text-lg text-gray-600 mb-8">
          Decentralized Academic Credential Verification
        </p>
        <div className="bg-white p-6 rounded-lg shadow-lg border space-y-4">
          <p className="text-sm text-gray-500">
            Blockchain-based credential verification system
          </p>
          <div className="flex gap-2 flex-wrap">
            <Button>Default</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
        </div>
      </main>
    </div>
  );
}

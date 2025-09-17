'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card'
import { Info, School, Building2, ArrowRight } from 'lucide-react'

export default function NoRolePage() {
  return (
    <div className="container mx-auto max-w-3xl px-6 py-16">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Info className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-2xl">
                No role linked to this wallet
              </CardTitle>
              <CardDescription className="mt-1">
                We couldn&apos;t match your connected wallet to a Student,
                Institution, or Employer role yet.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border p-4">
              <div className="flex items-center gap-2 font-medium">
                <School className="h-4 w-4" /> Students
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                You need at least one credential issued to this wallet to access
                the Student dashboard.
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                <li>
                  Ask your institution to issue your credential to this wallet.
                </li>
                <li>
                  Once issued, you&apos;ll be automatically recognized and
                  redirected.
                </li>
              </ul>
            </div>
            <div className="rounded-xl border p-4">
              <div className="flex items-center gap-2 font-medium">
                <Building2 className="h-4 w-4" /> Institutions &amp; Employers
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Register your organization to get verified and access your
                dashboard.
              </p>
              <div className="mt-3">
                <Link href="/register">
                  <Button className="w-full">
                    Register your organization
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Verification typically takes a few minutes.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

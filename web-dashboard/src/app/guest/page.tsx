import { Suspense } from 'react';
import GuestJournal from '@/components/GuestJournal';
export default function GuestPage() { return <Suspense fallback={<p role="status">正在打开示例手账…</p>}><GuestJournal/></Suspense>; }

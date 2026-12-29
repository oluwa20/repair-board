import { Technician } from './technician';

export type JobStatus = 'New' | 'Assigned' | 'Done';

/** A repair job, as the API sends it. */
export interface Job {
    id: string;
    customerName: string;
    address: string;
    problem: string;
    status: JobStatus;
    reportedAt: string;
    technician: Technician | null;
    finishedAt: string | null;
}

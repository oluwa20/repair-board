import { Routes } from '@angular/router';
import { Board } from './board/board';
import { ChooseTechnician } from './my-jobs/choose-technician';
import { MyJobs } from './my-jobs/my-jobs';

export const routes: Routes = [
    { path: '', component: Board, title: 'Repair board' },
    { path: 'my-jobs', component: ChooseTechnician, title: 'My jobs' },
    { path: 'my-jobs/:technicianId', component: MyJobs, title: 'My jobs' },
    { path: '**', redirectTo: '' },
];

import { BaseZeroApi, type Fa } from '@fa/ui';
import { GATE_APP } from '@/configs';

export interface Counts {
  total: number;
  errors: number;
  duration: number;
}

export interface ActivityDay extends Counts {
  date: string;
  users: number;
}

export interface UserRank extends Counts {
  id: string;
  name: string;
}

export interface ActivityReport {
  days: ActivityDay[];
  ranking: UserRank[];
  users: number;
}

export interface ActivityRange {
  start: string;
  end: string;
}

class ActivityApi extends BaseZeroApi {
  daily = (params: ActivityRange & { all: boolean; ranking: boolean; userId?: string }): Promise<Fa.Ret<ActivityReport>> =>
    this.get('daily', params);

  rebuild = (range: ActivityRange): Promise<Fa.Ret<number>> => this.post('rebuild', range);
}

export default new ActivityApi(GATE_APP.telemetry, 'apiActivity');

import { BaseApi, type Fa } from '@fa/ui';
import { GATE_APP } from '@/configs';
export interface Category {
  id: number;
  parentId: number;
  name: string;
  sort?: number;
  module: string;
}
export interface CategoryNode {
  id: number;
  name: string;
  parentId: number;
  sourceData: Category;
  children?: CategoryNode[];
}
export interface CategoryPosition { key: string; pid: string; index: number }
class CategoryApi extends BaseApi<Category, number> {
  tree = (module: string): Promise<Fa.Ret<CategoryNode[]>> => this.get(`allTree/${encodeURIComponent(module)}`);
  changePos = (items: CategoryPosition[]): Promise<Fa.Ret<boolean>> => this.post('changePos', items);
  moveUp = (id: number): Promise<Fa.Ret<boolean>> => this.get(`moveUp/${id}`);
  moveDown = (id: number): Promise<Fa.Ret<boolean>> => this.get(`moveDown/${id}`);
}
export const categoryApi = new CategoryApi(GATE_APP.admin, 'category');

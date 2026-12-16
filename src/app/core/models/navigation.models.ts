export interface NavModule {
  _id?: string;
  name: string;
  moduleCode: string;
  route: string;
  description?: string;
  icon?: string;
  isCore?: boolean;
  isPremium?: boolean;
  displayOrder: number;
  badge?: string | null;
  [key: string]: any;
}

export interface NavCategory {
  _id: string;
  name: string;
  categoryKey: string;
  icon?: string;
  placement: 'sidebar' | 'workspace' | 'settings' | 'all';
  displayOrder: number;
  modules: NavModule[];
  [key: string]: any;
}

export interface NavigationTree {
  categories: NavCategory[];
  standaloneModules: NavModule[];
}

export interface NavigationApiResponse {
  success: boolean;
  data: NavigationTree;
  message?: string;
}

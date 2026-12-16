export type ModulePlacement = 'sidebar' | 'workspace' | 'settings' | 'all';

export interface AppModuleItem {
  _id?: string;
  moduleId?: string;
  moduleCode: string;
  name: string;
  route: string;
  description?: string;
  icon?: string;
  category?: string;
  categoryId?: string | null;
  categoryName?: string;
  categoryKey?: string;
  categoryIcon?: string;
  categoryOrder?: number;
  category_order?: number;
  categoryDisplayOrder?: number;
  placement: ModulePlacement;
  displayOrder: number;
  isCore?: boolean;
  isPremium?: boolean;
  status?: string;
  badge?: string | null;
  [key: string]: any;
}

export interface SidebarModule {
  _id?: string;
  moduleId?: string;
  name: string;
  moduleCode: string;
  route: string;
  description?: string;
  icon?: string;
  category?: string;
  categoryId?: string | null;
  categoryName?: string;
  categoryKey?: string;
  categoryOrder?: number;
  category_order?: number;
  categoryDisplayOrder?: number;
  isCore?: boolean;
  isPremium?: boolean;
  badge?: string | null;
  displayOrder: number;
  placement?: ModulePlacement;
  [key: string]: any;
}

export interface SidebarCategory {
  _id: string | null;
  name: string;
  categoryName?: string;
  categoryKey?: string;
  categoryOrder?: number;
  icon?: string;
  placement?: ModulePlacement;
  displayOrder: number;
  modules: SidebarModule[];
  isExpanded?: boolean;
  [key: string]: any;
}

export interface NavigationData {
  standalone: SidebarModule[];
  categories: SidebarCategory[];
  workspaceModules: SidebarModule[];
}

export interface NavigationResponse {
  success: boolean;
  data: NavigationData;
  message?: string;
}

export interface ModulesResponse {
  success: boolean;
  data: AppModuleItem[];
  categories?: SidebarCategory[];
  message?: string;
  code?: string;
}

export interface ModuleCategoryGroup {
  category: string;
  categoryKey?: string;
  categoryOrder?: number;
  items: AppModuleItem[];
}

import { Injectable } from '@angular/core';
import { map } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

@Injectable({ providedIn: 'root' })
export class DesignationService {

  constructor(private api: ApiService) {}

  getAllDesignations() {
    return this.api.get<any>('designations').pipe(
      map(res => res.data)
    );
  }

  createDesignation(data: any) {
    return this.api.post('designations', data);
  }

  updateDesignation(id: string, data: any) {
    return this.api.put(`designations/${id}`, data);
  }

  getDesignationMeta() {
    return this.api.get<any>('designations/meta').pipe(
      map(res => res.data)
    );
  }

  deleteDesignation(id: string) {
    return this.api.delete(`designations/${id}`);
  }
}
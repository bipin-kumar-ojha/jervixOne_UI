import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AppUser, CreateUserDto, ApiResponse } from '../../../core/models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  constructor(private apiService: ApiService) {}

  createUser(data: CreateUserDto): Observable<ApiResponse<AppUser>> {
    return this.apiService.post<ApiResponse<AppUser>>('create-user', data);
  }

  getUsers(): Observable<ApiResponse<AppUser[]>> {
    return this.apiService.get<ApiResponse<AppUser[]>>('users');
  }

  getUserById(id: string): Observable<ApiResponse<AppUser>> {
    return this.apiService.get<ApiResponse<AppUser>>(`users/${id}`);
  }

  updateUser(id: string, data: Partial<AppUser>): Observable<ApiResponse<AppUser>> {
    return this.apiService.put<ApiResponse<AppUser>>(`users/${id}`, data);
  }

  deleteUser(id: string): Observable<ApiResponse<null>> {
    return this.apiService.delete<ApiResponse<null>>(`users/${id}`);
  }
}
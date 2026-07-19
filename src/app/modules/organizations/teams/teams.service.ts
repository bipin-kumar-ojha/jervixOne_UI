
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable, of } from 'rxjs';
import { CreateTeamDto, ApiResponse } from '../../../core/models/team.model';
import { Teams } from './teams.model';
import { ApiService } from '../../../core/services/api.service';

@Injectable({
  providedIn: 'root',
})
export class TeamsService {
   private teamsCache: Teams[] | null = null;
  
    constructor(private api: ApiService) {}
  
    getTeams(forceRefresh = false): Observable<Teams[]> {

  if (!forceRefresh && this.teamsCache) {
    console.log('Using cached teamsCache');
    return of(this.teamsCache);
  }

  return this.api.get<any>('teams').pipe(
    map(res => {

      const mapped: Teams[] = (res.data || []).map((team: any) => ({
        _id: team._id,

        teamName: team.teamName || '',

        teamLead: team.teamLead || {
          _id: '',
          name: '',
        },

        department: team.department || {
          _id: '',
          name: '',
        },

        members: team.members || [],
      }));

      this.teamsCache = mapped;

      console.log('Fetched teams from API', mapped);

      return mapped;
    })
  );
}
  
    createTeam(data: any) {
      this.teamsCache = null; // reset cache
      return this.api.post('teams', data);
    }
  
    deleteTeam(id: string) {
      this.teamsCache = null; // reset cache
      return this.api.delete(`teams/${id}`);
    }
  
   getTeamById(id: string) {
  return this.api.get<any>(`teams/${id}`).pipe(
    map(res => {

      const team = res.data;

      return {
        ...res,
        data: {
          _id: team._id,

          teamName: team.teamName,

          teamLead: team.teamLead || {
            _id: '',
            name: '',
          },

          department: team.department || {
            _id: '',
            name: '',
          },

          members: team.members || [],
        }
      };
    })
  );
}
}

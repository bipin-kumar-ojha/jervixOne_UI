import { Component } from '@angular/core';
import { FormBuilder, FormsModule, Validators } from '@angular/forms';
import { DesignationService } from '../../designations.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-designation-create',
  imports: [FormsModule],
  templateUrl: './designation-create.html',
  styleUrl: './designation-create.scss',
})
export class DesignationCreate {
  form: any;


  constructor(
    private fb: FormBuilder,
    private service: DesignationService,
    private router: Router
  ) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      level: [''],
      department: [''],
      salaryMin: [''],
      salaryMax: ['']
    });
  }

  

  submit() {
    this.service.createDesignation(this.form.value).subscribe(() => {
      this.router.navigate(['/app/organizations/designations']);
    });
  }
}

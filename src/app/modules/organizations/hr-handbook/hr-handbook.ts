import { Component } from '@angular/core';

@Component({
  selector: 'app-hr-handbook',
  imports: [],
  templateUrl: './hr-handbook.html',
  styleUrl: './hr-handbook.scss',
})
export class HrHandbook {
  showUpload = false;
  showPreview = false;

  openUpload(): void {
    this.showUpload = true;
  }

  closeUpload(): void {
    this.showUpload = false;
  }

  togglePreview(): void {
    this.showPreview = !this.showPreview;
  }
}

import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { formatTime } from '../../../../../shared/utils/time';
import { TrainingList } from '../../../../../shared/models/training.model';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideDynamicIcon } from '@lucide/angular';

import { TrainingService } from '../../../../../shared/services/training-session.service';
import pdfMake from 'pdfmake/build/pdfmake';
import 'pdfmake/build/vfs_fonts';
import { TDocumentDefinitions } from 'pdfmake/interfaces';

@Component({
  selector: 'app-training-details-page',
  imports: [CommonModule, RouterLink, LucideDynamicIcon],
  templateUrl: './training-details-page.html',
  styleUrl: './training-details-page.scss',
})
export class TrainingDetailsPage {
  trainingService = inject(TrainingService);
  activedRoute = inject(ActivatedRoute);

  ngOnInit() {
    this.time = formatTime(this.selectedTraining.estimatedTime);
    this.getWorkout();
  }

  routerId: string = '';
  time: string = '';
  stepsView: boolean = false;
  selectedTraining: TrainingList = {
    name: '',
    estimatedTime: 0,
    exercises: [],
  };
  // @Output() goWorkout = new EventEmitter<any[]>();
  // @Output() goBack = new EventEmitter<void>();

  getWorkout() {
    const id = this.activedRoute.snapshot.paramMap.get('id');
    if (!id) return;

    this.routerId = id;
    this.trainingService.getTraining(id).subscribe({
      next: (response) => {
        if (!response) return;
        this.time = formatTime(response.estimatedTime);
        this.selectedTraining = response;
        // this.calculateTime();
        console.log('selectedTraining', this.selectedTraining);
      },
      error: console.error,
    });
  }

  backToList() {
    // this.goBack.emit();
  }

  goToWorkout() {
    // this.goWorkout.emit();
  }
  generateRaport() {
    const training = this.selectedTraining;
    const headerColor = '#191529';
    const exercises = training.exercises.filter(
      (exercise) => !exercise.isBreak && exercise.type !== 'break',
    );
    const setsCount = exercises.reduce(
      (sum, exercise) => sum + exercise.sets.length,
      0,
    );

    const docDefinition: TDocumentDefinitions = {
      pageSize: 'A4',
      pageMargins: [40, 40, 40, 40],
      content: [
        {
          text: `${training.name}`,
          style: 'header',
        },
        {
          columns: [
            {
              stack: [
                { text: 'CZAS TRENINGU', style: 'summaryLabel' },
                {
                  text: `${formatTime(training.estimatedTime)} h`,
                  style: 'summaryValue',
                },
              ],
            },
            {
              stack: [
                { text: 'ILOŚĆ ĆWICZEŃ', style: 'summaryLabel' },
                { text: `${exercises.length}`, style: 'summaryValue' },
              ],
            },
            {
              stack: [
                { text: 'ILOŚĆ SERII', style: 'summaryLabel' },
                { text: `${setsCount}`, style: 'summaryValue' },
              ],
            },
          ],
          columnGap: 12,
          margin: [0, 0, 0, 20],
        },
        {
          table: {
            headerRows: 1,
            widths: ['*', 160, 45],
            body: [
              ['Nazwa ćwiczenia', 'Parametry serii', 'Przerwa'].map((text) => ({
                text,
                style: 'tableHeader',
              })),
              ...training.exercises.map((e) => [
                e.name,
                e.sets.map(
                  (s) =>
                    `${s.weight ?? 0} kg x ${
                      s.timeCount !== 0
                        ? `${s.timeCount} sek.`
                        : `${s.repsCount} powt.`
                    }`,
                ),
                `${e.breakTime} s.`,
              ]),
            ],
          },
          layout: {
            fillColor: (rowIndex) =>
              rowIndex === 0
                ? headerColor
                : rowIndex % 2 === 0
                  ? '#f2f2f2'
                  : '#ffffff',
            paddingLeft: () => 10,
            paddingRight: () => 10,
            paddingTop: () => 6,
            paddingBottom: () => 6,
          },
        },
      ],
      styles: {
        summaryLabel: {
          fontSize: 9,
          bold: true,
          color: headerColor,
          margin: [0, 0, 0, 4],
        },
        summaryValue: {
          fontSize: 18,
          bold: true,
          color: headerColor,
        },
        header: {
          fontSize: 20,
          bold: true,
          color: headerColor,
          margin: [0, 0, 0, 10],
        },
        tableHeader: {
          fillColor: headerColor,
          color: '#ffffff',
          bold: true,
        },
      },
    };
    void pdfMake
      .createPdf(docDefinition)
      .download(`Plan treningowy - ${training.name}`);
  }
}

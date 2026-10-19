import type { CollectionConfig } from 'payload'

export const Tasks: CollectionConfig = {
  slug: 'tasks',
  labels: {
    singular: 'Task Assignment',
    plural: 'Task Assignments',
  },
  admin: {
    useAsTitle: 'title',
    description: 'Assign tasks to ambassadors using their registered email address.',
  },
  fields: [
    {
      name: 'title',
      label: 'Task Title',
      type: 'text',
      required: true,
    },
    {
      name: 'ambassadorName',
      label: 'Ambassador Name',
      type: 'text',
      required: true,
    },
    {
      name: 'ambassadorEmail',
      label: 'Ambassador Email',
      type: 'email',
      required: true,
      admin: {
        description: "Enter the ambassador's registered email address.",
      },
    },
    {
      name: 'dueDate',
      label: 'Due Date',
      type: 'date',
    },
    {
      name: 'description',
      label: 'Task Description',
      type: 'textarea',
      admin: {
        description: 'Write a detailed description of the task.',
      },
    },
  ],
}

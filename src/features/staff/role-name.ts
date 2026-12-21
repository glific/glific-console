// Labels arrive as stored ("Glific_admin"); show them as words.
export const roleName = (label: string) => label.replace(/_/g, " ");

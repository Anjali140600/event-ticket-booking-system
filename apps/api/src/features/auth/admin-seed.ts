export interface AdminSeedInput {
  email: string;
  password: string;
}

export const seedAdmin = async (_input: AdminSeedInput): Promise<void> => {
  void _input;
  throw new Error('Admin seeding is not implemented.');
};

export interface Teams {
  _id: string;
  teamName: string;

  department: {
    _id: string;
    name: string;
  };

  teamLead: {
    _id: string;
    name: string;
  };

  members: {
    _id: string;
    name: string;
  }[];
}
import api from "./auth";
import type { Employee, EmployeeCreate } from "../types";

export async function getEmployees(): Promise<Employee[]> {
  const { data } = await api.get<Employee[]>("/employees");
  return data;
}

export async function createEmployee(body: EmployeeCreate): Promise<Employee> {
  const { data } = await api.post<Employee>("/employees", body);
  return data;
}

export async function deleteEmployee(id: string): Promise<void> {
  await api.delete(`/employees/${id}`);
}

export async function getEmployee(id: string): Promise<Employee> {
  const { data } = await api.get<Employee>(`/employees/${id}`);
  return data;
}

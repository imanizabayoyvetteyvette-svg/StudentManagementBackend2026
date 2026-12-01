import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { Colors } from '@/constants/Colors';
import { getApiErrorMessage } from '@/services/api';
import type { Student, StudentPayload } from '@/types';

interface StudentFormModalProps {
  visible: boolean;
  initialStudent?: Student | null;
  onClose: () => void;
  onSubmit: (payload: StudentPayload) => Promise<void>;
}

const GENDERS = ['Male', 'Female', 'Other'] as const;

export function StudentFormModal({
  visible,
  initialStudent,
  onClose,
  onSubmit,
}: StudentFormModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<string>('Male');
  const [dateOfBirth, setDateOfBirth] = useState('2004-01-15');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [department, setDepartment] = useState('');
  const [academicYear, setAcademicYear] = useState('Year 1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setError(null);
      if (initialStudent) {
        setFirstName(initialStudent.first_name);
        setLastName(initialStudent.last_name);
        setRegistrationNumber(initialStudent.registration_number);
        setEmail(initialStudent.email);
        setGender(initialStudent.gender);
        setDateOfBirth(initialStudent.date_of_birth);
        setPhoneNumber(initialStudent.phone_number);
        setAddress(initialStudent.address);
        setDepartment(initialStudent.department);
        setAcademicYear(initialStudent.academic_year);
      } else {
        setFirstName('');
        setLastName('');
        setRegistrationNumber('');
        setEmail('');
        setGender('Male');
        setDateOfBirth('2004-01-15');
        setPhoneNumber('');
        setAddress('');
        setDepartment('');
        setAcademicYear('Year 1');
      }
    }
  }, [initialStudent, visible]);

  const handleSave = async () => {
    setError(null);
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !registrationNumber.trim() ||
      !email.trim() ||
      !dateOfBirth.trim() ||
      !phoneNumber.trim() ||
      !address.trim() ||
      !department.trim() ||
      !academicYear.trim()
    ) {
      setError('Please fill in all required student fields.');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        registration_number: registrationNumber.trim().toUpperCase(),
        email: email.trim().toLowerCase(),
        gender,
        date_of_birth: dateOfBirth.trim(),
        phone_number: phoneNumber.trim(),
        address: address.trim(),
        department: department.trim(),
        academic_year: academicYear.trim(),
      });
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save student record.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {initialStudent ? 'Edit Student' : 'Register New Student'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {error ? <Text style={styles.errorBox}>{error}</Text> : null}

            <AppInput label="First Name" value={firstName} onChangeText={setFirstName} placeholder="John" />
            <AppInput label="Last Name" value={lastName} onChangeText={setLastName} placeholder="Doe" />
            <AppInput
              label="Registration Number"
              value={registrationNumber}
              onChangeText={setRegistrationNumber}
              autoCapitalize="characters"
              placeholder="REG-2026-001"
            />
            <AppInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="student@university.edu"
            />

            <Text style={styles.fieldLabel}>Gender</Text>
            <View style={styles.chipRow}>
              {GENDERS.map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[styles.chip, gender === g && styles.chipSelected]}
                  onPress={() => setGender(g)}>
                  <Text style={[styles.chipText, gender === g && styles.chipTextSelected]}>
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <AppInput
              label="Date of Birth (YYYY-MM-DD)"
              value={dateOfBirth}
              onChangeText={setDateOfBirth}
              placeholder="2004-05-15"
            />
            <AppInput
              label="Phone Number"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              placeholder="+250788123456"
            />
            <AppInput label="Address" value={address} onChangeText={setAddress} placeholder="KG 123 St, Kigali" />
            <AppInput
              label="Department"
              value={department}
              onChangeText={setDepartment}
              placeholder="Computer Science"
            />
            <AppInput
              label="Academic Year"
              value={academicYear}
              onChangeText={setAcademicYear}
              placeholder="Year 1"
            />

            <AppButton
              title={initialStudent ? 'Save Changes' : 'Register Student'}
              onPress={handleSave}
              loading={loading}
              style={{ marginTop: 8, marginBottom: 20 }}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  closeText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
  errorBox: {
    backgroundColor: Colors.dangerLight,
    color: Colors.danger,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
});

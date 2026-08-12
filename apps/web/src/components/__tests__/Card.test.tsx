import React from 'react';
import { render, screen } from '@testing-library/react';
import { Card, CardHeader, CardBody, CardFooter } from '../Card';

describe('Card Component', () => {
  describe('Card', () => {
    it('renders card with children', () => {
      render(<Card>Content</Card>);
      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('applies shadow-sm by default', () => {
      const { container } = render(<Card>Content</Card>);
      const card = container.firstChild;
      expect(card).toHaveClass('shadow-sm');
    });

    it('applies shadow-lg when elevated is true', () => {
      const { container } = render(<Card elevated>Content</Card>);
      const card = container.firstChild;
      expect(card).toHaveClass('shadow-lg');
    });

    it('applies custom className', () => {
      const { container } = render(<Card className="custom">Content</Card>);
      const card = container.firstChild;
      expect(card).toHaveClass('custom');
    });

    it('has white background and border', () => {
      const { container } = render(<Card>Content</Card>);
      const card = container.firstChild;
      expect(card).toHaveClass('bg-white', 'border', 'border-gray-200');
    });
  });

  describe('CardHeader', () => {
    it('renders header with children', () => {
      render(<CardHeader>Header</CardHeader>);
      expect(screen.getByText('Header')).toBeInTheDocument();
    });

    it('renders title when provided', () => {
      render(<CardHeader title="Test Title">Content</CardHeader>);
      expect(screen.getByText('Test Title')).toBeInTheDocument();
    });

    it('applies correct classes', () => {
      const { container } = render(<CardHeader>Content</CardHeader>);
      const header = container.firstChild;
      expect(header).toHaveClass('border-b', 'border-gray-200', 'px-6', 'py-4');
    });

    it('applies title styling', () => {
      render(<CardHeader title="Title">Content</CardHeader>);
      const title = screen.getByText('Title');
      expect(title).toHaveClass('text-lg', 'font-semibold');
    });
  });

  describe('CardBody', () => {
    it('renders body with children', () => {
      render(<CardBody>Body Content</CardBody>);
      expect(screen.getByText('Body Content')).toBeInTheDocument();
    });

    it('applies correct classes', () => {
      const { container } = render(<CardBody>Content</CardBody>);
      const body = container.firstChild;
      expect(body).toHaveClass('px-6', 'py-4');
    });

    it('applies custom className', () => {
      const { container } = render(<CardBody className="custom">Content</CardBody>);
      const body = container.firstChild;
      expect(body).toHaveClass('custom');
    });
  });

  describe('CardFooter', () => {
    it('renders footer with children', () => {
      render(<CardFooter>Footer</CardFooter>);
      expect(screen.getByText('Footer')).toBeInTheDocument();
    });

    it('applies correct classes', () => {
      const { container } = render(<CardFooter>Content</CardFooter>);
      const footer = container.firstChild;
      expect(footer).toHaveClass('border-t', 'border-gray-200', 'px-6', 'py-4');
    });
  });

  describe('Card composition', () => {
    it('renders complete card structure', () => {
      render(
        <Card>
          <CardHeader title="Card Title">Header</CardHeader>
          <CardBody>Body Content</CardBody>
          <CardFooter>Footer</CardFooter>
        </Card>
      );

      expect(screen.getByText('Card Title')).toBeInTheDocument();
      expect(screen.getByText('Body Content')).toBeInTheDocument();
      expect(screen.getByText('Footer')).toBeInTheDocument();
    });

    it('maintains order of sections', () => {
      const { container } = render(
        <Card>
          <CardHeader>Header</CardHeader>
          <CardBody>Body</CardBody>
          <CardFooter>Footer</CardFooter>
        </Card>
      );

      const children = container.firstChild?.childNodes;
      expect(children?.[0]).toHaveTextContent('Header');
      expect(children?.[1]).toHaveTextContent('Body');
      expect(children?.[2]).toHaveTextContent('Footer');
    });
  });
});
